const nodemailer = require("nodemailer");

let transporter;

const getAppBaseUrl = () => {
    return (
        process.env.APP_BASE_URL ||
        process.env.FRONTEND_URL ||
        "http://localhost:5173"
    ).replace(/\/+$/, "");
};

const isEmailConfigured = () => {
    return Boolean(
        process.env.SMTP_HOST &&
            process.env.SMTP_PORT &&
            process.env.SMTP_USER &&
            process.env.SMTP_PASS
    );
};

const getTransporter = () => {
    if (transporter) {
        return transporter;
    }

    if (!isEmailConfigured()) {
        throw new Error(
            "Email service is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS."
        );
    }

    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: String(process.env.SMTP_SECURE || "false") === "true",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });

    return transporter;
};

const getFromAddress = () => {
    const fromEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER;
    const fromName = process.env.SMTP_FROM_NAME || "NailAI Health";

    return `${fromName} <${fromEmail}>`;
};

const sendEmail = async({ to, subject, html, text }) => {
    const activeTransporter = getTransporter();

    await activeTransporter.sendMail({
        from: getFromAddress(),
        to,
        subject,
        html,
        text,
    });
};

const sendVerificationEmail = async({ to, name, role, token }) => {
    const verificationUrl =
        `${getAppBaseUrl()}/verify-email?role=${encodeURIComponent(role)}&token=${encodeURIComponent(token)}`;

    await sendEmail({
        to,
        subject: "Confirm your NailAI Health account",
        text:
            `Hello ${name},\n\n` +
            "Thanks for registering with NailAI Health.\n" +
            `Confirm your email by opening this link:\n${verificationUrl}\n\n` +
            "If you did not create this account, you can ignore this email.",
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
                <h2 style="margin-bottom: 16px;">Confirm your NailAI Health account</h2>
                <p>Hello ${name},</p>
                <p>Thanks for registering as a ${role}. Please confirm your email address to activate your account.</p>
                <p style="margin: 24px 0;">
                    <a href="${verificationUrl}" style="background:#34d399;color:#0f172a;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;display:inline-block;">
                        Confirm email
                    </a>
                </p>
                <p>If the button does not work, open this link:</p>
                <p><a href="${verificationUrl}">${verificationUrl}</a></p>
                <p>If you did not create this account, you can ignore this email.</p>
            </div>
        `,
    });
};

const sendPasswordResetEmail = async({ to, name, role, token }) => {
    const resetUrl =
        `${getAppBaseUrl()}/reset-password?role=${encodeURIComponent(role)}&token=${encodeURIComponent(token)}`;

    await sendEmail({
        to,
        subject: "Reset your NailAI Health password",
        text:
            `Hello ${name},\n\n` +
            "We received a request to reset your password.\n" +
            `Open this link to set a new password:\n${resetUrl}\n\n` +
            "If you did not request this, you can ignore this email.",
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
                <h2 style="margin-bottom: 16px;">Reset your password</h2>
                <p>Hello ${name},</p>
                <p>We received a request to reset the password for your ${role} account.</p>
                <p style="margin: 24px 0;">
                    <a href="${resetUrl}" style="background:#34d399;color:#0f172a;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;display:inline-block;">
                        Create new password
                    </a>
                </p>
                <p>If the button does not work, open this link:</p>
                <p><a href="${resetUrl}">${resetUrl}</a></p>
                <p>If you did not request this, you can ignore this email.</p>
            </div>
        `,
    });
};

module.exports = {
    getAppBaseUrl,
    isEmailConfigured,
    sendVerificationEmail,
    sendPasswordResetEmail,
};
