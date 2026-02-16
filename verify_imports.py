import sys
import os

# Add backend to sys.path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

try:
    print("Importing backend.utils.ocr...")
    import utils.ocr
    print("Success")

    print("Importing backend.services.ocr_service...")
    import services.ocr_service
    print("Success")

    print("Importing backend.main...")
    import main
    print("Success")

except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
