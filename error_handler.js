const nodemailer = require('nodemailer');
const fs = require('fs');
const EMAIL_CREDENTIALS_FILE = '/home/jules/.credentials/system_email/email_credentials.json';

class MaploadError extends Error {
    constructor(message, data = {}, html = null) {
        super(message);
        this.name = this.constructor.name;
        this.data = data;
        this.html = html ?? '<p>${message}</p>';
        Error.captureStackTrace(this, this.constructor);
    };
    toHtml = function(){
        // json is prettified by null, 2
        return `
            ${this.html}
            <h2>State Data</h2>
            <pre><code>
            ${JSON.stringify(this.data, null, 2)}
            </code></pre>
            <h2>Stack Trace</h2>
            <pre><code>
            ${this.stack}
            </code></pre>
        `;
    }
    toString = function(){
        return `
            Error: ${this.message}
            ---
            State data:
            ${JSON.stringify(this.data, null, 2)}
            ---
            Stack Trace:
            ${this.stack}
        `;
    }
};
exports.MaploadError = MaploadError;

async function send_error_email(error, subject){
    let cred_data = await fs.promises.readFile(EMAIL_CREDENTIALS_FILE);
    let cred = JSON.parse(cred_data);
    // Create a test account or replace with real credentials.
    const transporter = nodemailer.createTransport({
        host: cred.host,
        port: cred.port,
        secure: cred.secure, // true for 465, false for other ports
        auth: {
            user: cred.user,
            pass: cred.pass,
        },
    });
    let html;
    if (error instanceof MaploadError) {
        html = error.toHtml();
    } else {
        html = '<pre><code>' + error.stack || error.toString() + '</code></pre>';
    }
    console.log|('Created transporter');
    // Wrap in an async IIFE so we can use await.
    try{
        console.log('About to send email');
        const info = await transporter.sendMail({
            from: '"Maploading System" <' + cred.from + '>',
            to: cred.to,
            subject: subject,
            text: error.toString(), // plain‑text body
            html: html, // HTML body
        });

        console.log("Message sent:", info.messageId);
        console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
    }catch(err){
        console.error(err.toString());
        // what to do here!
    }
}
exports.send_error_email = send_error_email;
