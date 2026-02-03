import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings

def test_email():
    print(f"CWD: {os.getcwd()}")
    print(f".env exists: {os.path.exists('.env')}")
    if os.path.exists('.env'):
        with open('.env') as f:
            print("--- .env preview ---")
            print(f.read()[:50]) # Print first 50 chars to check
            print("----------------")

    print(f"Testing connection to {settings.SMTP_HOST}:{settings.SMTP_PORT}")
    print(f"User: {settings.SMTP_USER}")
    print(f"Password Loaded: {'Yes' if settings.SMTP_PASSWORD else 'No'}")
    print(f"Password Length: {len(settings.SMTP_PASSWORD)}")
    print(f"Password First Char: {settings.SMTP_PASSWORD[0] if settings.SMTP_PASSWORD else 'N/A'}")
    
    msg = MIMEMultipart("alternative")
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
    msg["To"] = settings.SMTP_USER
    msg["Subject"] = "Test Email from Placement Portal"
    msg.attach(MIMEText("If you see this, email configuration is correct!", "plain"))

    try:
        password = settings.SMTP_PASSWORD.replace(" ", "")
        
        server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT)
        server.set_debuglevel(1)  # Enable debug output
        server.starttls()
        server.login(settings.SMTP_USER, password)
        server.sendmail(settings.SMTP_FROM_EMAIL, settings.SMTP_USER, msg.as_string())
        server.quit()
        
        print("✅ Email sent successfully!")
    except Exception as e:
        print(f"❌ Email failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_email()
