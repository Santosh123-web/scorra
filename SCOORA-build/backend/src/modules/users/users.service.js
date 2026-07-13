const db = require('../../config/database');
const redis = require('../../config/redis');
const { AppError } = require('../../middleware/errorHandler.middleware');
const { sendOtpEmail, generateOtp, hashOtp } = require('../auth/otp.util');

// ── Get Profile ───────────────────────────────────────────────
const getProfile = async (username, currentUserId = null) => {
    const { rows } = await db.query(
        `SELECT u.id, u.email, u.username, u.full_name, u.role, u.avatar_url, u.cover_url, u.bio,
            u.location, u.website, u.is_verified, u.profile_completion,
            u.follower_count, u.following_count, u.post_count, u.created_at,
            (SELECT json_object(
                'id', ap.id, 'sport_category', ap.sport_category, 'position', ap.position, 
                'team', ap.team, 'achievements', ap.achievements, 'performance_stats', ap.performance_stats,
                'height', ap.height, 'weight', ap.weight, 'date_of_birth', ap.date_of_birth, 'career_start', ap.career_start
            ) FROM athlete_profiles ap WHERE ap.user_id = u.id) AS athlete_profile,
            (SELECT json_object(
                'id', cp.id, 'sport_category', cp.sport_category, 'experience_years', cp.experience_years,
                'specialization', cp.specialization, 'certifications', cp.certifications,
                'coaching_philosophy', cp.coaching_philosophy
            ) FROM coach_profiles cp WHERE cp.user_id = u.id) AS coach_profile,
            (SELECT json_object(
                'id', sp.id, 'company_name', sp.company_name, 'industry', sp.industry,
                'brand_description', sp.brand_description, 'website', sp.website, 'budget_range', sp.budget_range
            ) FROM sponsor_profiles sp WHERE sp.user_id = u.id) AS sponsor_profile
     FROM users u
     WHERE u.username = $1`,
        [username]
    );
    if (rows.length === 0) throw new AppError('User not found', 404);

    const profile = rows[0];
    // Filter profiles based on role and parse JSON strings
    if (profile.role !== 'athlete') profile.athlete_profile = null;
    else if (typeof profile.athlete_profile === 'string') profile.athlete_profile = JSON.parse(profile.athlete_profile);
    
    if (profile.role !== 'coach') profile.coach_profile = null;
    else if (typeof profile.coach_profile === 'string') profile.coach_profile = JSON.parse(profile.coach_profile);
    
    if (profile.role !== 'sponsor') profile.sponsor_profile = null;
    else if (typeof profile.sponsor_profile === 'string') profile.sponsor_profile = JSON.parse(profile.sponsor_profile);

    if (currentUserId) {
        const follow = await db.query(
            'SELECT id FROM followers WHERE follower_id = $1 AND following_id = $2',
            [currentUserId, profile.id]
        );
        profile.is_following = follow.rows.length > 0;
    }

    return profile;
};

// ── Update Profile ────────────────────────────────────────────
const updateProfile = async (userId, role, data) => {
    const { full_name, bio, location, website, avatar_url, cover_url } = data;

    await db.query(
        `UPDATE users SET full_name = COALESCE($1, full_name), bio = COALESCE($2, bio),
     location = COALESCE($3, location), website = COALESCE($4, website),
     avatar_url = COALESCE($5, avatar_url), cover_url = COALESCE($6, cover_url)
     WHERE id = $7`,
        [full_name, bio, location, website, avatar_url, cover_url, userId]
    );

    // Update role-specific profile
    if (role === 'athlete' && data.athlete) {
        const a = data.athlete;
        await db.query(
            `UPDATE athlete_profiles SET
       sport_category = COALESCE($1, sport_category), position = COALESCE($2, position),
       team = COALESCE($3, team), achievements = COALESCE($4, achievements),
       performance_stats = COALESCE($5, performance_stats),
       height = COALESCE($6, height), weight = COALESCE($7, weight),
       date_of_birth = COALESCE($8, date_of_birth), career_start = COALESCE($9, career_start)
       WHERE user_id = $10`,
            [a.sport_category, a.position, a.team,
            a.achievements ? JSON.stringify(a.achievements) : null,
            a.performance_stats ? JSON.stringify(a.performance_stats) : null,
            a.height, a.weight, a.date_of_birth, a.career_start, userId]
        );
    } else if (role === 'coach' && data.coach) {
        const c = data.coach;
        await db.query(
            `UPDATE coach_profiles SET
       sport_category = COALESCE($1, sport_category), experience_years = COALESCE($2, experience_years),
       specialization = COALESCE($3, specialization),
       certifications = COALESCE($4, certifications), coaching_philosophy = COALESCE($5, coaching_philosophy)
       WHERE user_id = $6`,
            [c.sport_category, c.experience_years, c.specialization,
            c.certifications ? JSON.stringify(c.certifications) : null,
            c.coaching_philosophy, userId]
        );
    } else if (role === 'sponsor' && data.sponsor) {
        const s = data.sponsor;
        await db.query(
            `UPDATE sponsor_profiles SET
       company_name = COALESCE($1, company_name), industry = COALESCE($2, industry),
       brand_description = COALESCE($3, brand_description), website = COALESCE($4, website),
       budget_range = COALESCE($5, budget_range)
       WHERE user_id = $6`,
            [s.company_name, s.industry, s.brand_description, s.website, s.budget_range, userId]
        );
    }

    await updateProfileCompletion(userId, role);
    return getProfile((await db.query('SELECT username FROM users WHERE id=$1', [userId])).rows[0].username, userId);
};

// ── Profile completion ────────────────────────────────────────
const updateProfileCompletion = async (userId, role) => {
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
    const user = rows[0];
    let fields = [user.full_name, user.bio, user.avatar_url, user.location];
    let total = 6;

    if (role === 'athlete') {
        const { rows: ap } = await db.query('SELECT * FROM athlete_profiles WHERE user_id = $1', [userId]);
        if (ap[0]) { fields.push(ap[0].sport_category, ap[0].position); }
    } else if (role === 'coach') {
        const { rows: cp } = await db.query('SELECT * FROM coach_profiles WHERE user_id = $1', [userId]);
        if (cp[0]) { fields.push(cp[0].sport_category, cp[0].specialization); }
    } else if (role === 'sponsor') {
        const { rows: sp } = await db.query('SELECT * FROM sponsor_profiles WHERE user_id = $1', [userId]);
        if (sp[0]) { fields.push(sp[0].company_name, sp[0].industry); }
    }

    const filled = fields.filter(f => f && f !== '' && f !== '[]' && f !== '{}').length;
    const pct = Math.round((filled / total) * 100);
    await db.query('UPDATE users SET profile_completion = $1 WHERE id = $2', [pct, userId]);
};

// ── Complete Onboarding ───────────────────────────────────────
const completeOnboarding = async (userId, role, data) => {
    await updateProfile(userId, role, data);
    await db.query('UPDATE users SET is_onboarded = true WHERE id = $1', [userId]);
    return { message: 'Onboarding completed' };
};

// ── Follow / Unfollow ─────────────────────────────────────────
const followUser = async (followerId, followingId) => {
    if (followerId === followingId) throw new AppError('Cannot follow yourself', 400);

    await db.query(
        'INSERT INTO followers (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [followerId, followingId]
    );
    await db.query('UPDATE users SET following_count = following_count + 1 WHERE id = $1', [followerId]);
    await db.query('UPDATE users SET follower_count = follower_count + 1 WHERE id = $1', [followingId]);

    // Notification
    await db.query(
        `INSERT INTO notifications (user_id, actor_id, type, title, reference_id, reference_type)
     VALUES ($1, $2, 'follow', 'started following you', $2, 'user')`,
        [followingId, followerId]
    );

    return { message: 'Followed successfully' };
};

const unfollowUser = async (followerId, followingId) => {
    const { rowCount } = await db.query(
        'DELETE FROM followers WHERE follower_id = $1 AND following_id = $2',
        [followerId, followingId]
    );
    if (rowCount > 0) {
        await db.query('UPDATE users SET following_count = MAX(following_count - 1, 0) WHERE id = $1', [followerId]);
        await db.query('UPDATE users SET follower_count = MAX(follower_count - 1, 0) WHERE id = $1', [followingId]);
    }
    return { message: 'Unfollowed successfully' };
};

// ── Get followers / following ─────────────────────────────────
const getFollowers = async (userId, page = 1, limit = 20) => {
    const offset = (page - 1) * limit;
    const { rows } = await db.query(
        `SELECT u.id, u.username, u.full_name, u.avatar_url, u.role, u.is_verified
     FROM followers f JOIN users u ON f.follower_id = u.id
     WHERE f.following_id = $1 ORDER BY f.created_at DESC LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
    );
    return rows;
};

const getFollowing = async (userId, page = 1, limit = 20) => {
    const offset = (page - 1) * limit;
    const { rows } = await db.query(
        `SELECT u.id, u.username, u.full_name, u.avatar_url, u.role, u.is_verified
     FROM followers f JOIN users u ON f.following_id = u.id
     WHERE f.follower_id = $1 ORDER BY f.created_at DESC LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
    );
    return rows;
};

// ── Search Users ──────────────────────────────────────────────
const searchUsers = async (query, role, page = 1, limit = 20) => {
    const offset = (page - 1) * limit;
    let sql = `SELECT id, username, full_name, avatar_url, role, is_verified, bio
             FROM users WHERE (username LIKE $1 OR full_name LIKE $1)`;
    const params = [`%${query}%`];

    if (role) {
        sql += ` AND role = $2`;
        params.push(role);
    }
    sql += ` ORDER BY follower_count DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const { rows } = await db.query(sql, params);
    return rows;
};

// ── Suggestions ───────────────────────────────────────────────
const getSuggestions = async (userId, limit = 10) => {
    const { rows } = await db.query(
        `SELECT u.id, u.username, u.full_name, u.avatar_url, u.role, u.is_verified, u.bio
     FROM users u
     WHERE u.id != $1
       AND u.id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
     ORDER BY u.follower_count DESC LIMIT $2`,
        [userId, limit]
    );
    return rows;
};

// ── Settings ────────────────────────────────────────────────────────────────
const ensureSettingsRow = async (userId) => {
    await db.query(
        `INSERT INTO user_settings (id, user_id)
         VALUES (lower(hex(randomblob(16))), $1) ON CONFLICT(user_id) DO NOTHING`,
        [userId]
    );
};

const getSettings = async (userId) => {
    await ensureSettingsRow(userId);
    const { rows } = await db.query(
        `SELECT notification_email, notification_push, notification_sms, privacy_profile, privacy_messages
         FROM user_settings WHERE user_id = $1`,
        [userId]
    );
    return rows[0];
};

const updateSettings = async (userId, payload) => {
    await ensureSettingsRow(userId);
    const { notification_email, notification_push, notification_sms, privacy_profile, privacy_messages } = payload;
    await db.query(
        `UPDATE user_settings
         SET notification_email = COALESCE($1, notification_email),
             notification_push = COALESCE($2, notification_push),
             notification_sms = COALESCE($3, notification_sms),
             privacy_profile = COALESCE($4, privacy_profile),
             privacy_messages = COALESCE($5, privacy_messages),
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $6`,
        [notification_email, notification_push, notification_sms, privacy_profile, privacy_messages, userId]
    );
    return getSettings(userId);
};

const changeEmail = async (userId, newEmail) => {
    const email = newEmail.trim().toLowerCase();
    const exists = await db.query('SELECT id FROM users WHERE LOWER(email)=LOWER($1)', [email]);
    if (exists.rows.length > 0) throw new AppError('Email already in use', 400);

    const otp = generateOtp();
    const otpHash = await hashOtp(otp);
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

    await db.query(
        'UPDATE users SET email=$1, is_email_verified=false, otp_code=$2, otp_expires_at=$3 WHERE id=$4',
        [email, otpHash, otpExpires, userId]
    );
    await db.query('DELETE FROM refresh_tokens WHERE user_id=$1', [userId]);
    await sendOtpEmail(email, otp, 'Verify your new email');
    return { message: 'Email updated. Please verify with the OTP sent to your new address.' };
};

module.exports = {
    getProfile, updateProfile, completeOnboarding,
    followUser, unfollowUser, getFollowers, getFollowing,
    searchUsers, getSuggestions, updateProfileCompletion,
    getSettings, updateSettings, changeEmail,
};
