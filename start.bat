@echo off
echo Starting MRI Brain Tumor Detection System...
echo.

:: Check if requirements are installed, if not, it will install them
echo Checking dependencies...
pip install -r requirements.txt

echo.
echo Starting the server...
python app.py
pause
