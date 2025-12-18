@echo off
echo 🚀 Setting up Temple Directory Backend...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Install dependencies
echo 📦 Installing dependencies...
npm install

REM Create .env file if it doesn't exist
if not exist .env (
    echo 📝 Creating .env file...
    (
        echo NODE_ENV=development
        echo PORT=3000
        echo.
        echo # Database Configuration
        echo MONGODB_URI=mongodb://localhost:27017/temple_directory
        echo.
        echo # JWT Configuration
        echo JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
        echo JWT_EXPIRE=7d
        echo JWT_REFRESH_SECRET=your_super_secret_refresh_key_change_this_in_production
        echo JWT_REFRESH_EXPIRE=30d
        echo.
        echo # Email Configuration
        echo EMAIL_HOST=smtp.gmail.com
        echo EMAIL_PORT=587
        echo EMAIL_USERNAME=your_email@gmail.com
        echo EMAIL_PASSWORD=your_app_password
        echo EMAIL_FROM=noreply@templedirectory.com
        echo.
        echo # CORS Configuration
        echo CORS_ORIGIN=http://localhost:3000
        echo CORS_CREDENTIALS=true
    ) > .env
    echo ✅ .env file created. Please update the values as needed.
) else (
    echo ✅ .env file already exists.
)

echo.
echo 🎉 Setup complete!
echo.
echo Next steps:
echo 1. Update the .env file with your actual values
echo 2. Make sure MongoDB is running
echo 3. Run 'npm run dev' to start the development server
echo 4. Import the Postman collection from postman/ folder to test the API
echo.
echo Happy coding! 🏛️
pause
