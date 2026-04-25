import os
from flask import Flask, render_template, request, redirect, url_for, flash
from werkzeug.utils import secure_filename
from predict import analyze_audio

app = Flask(__name__)
app.secret_key = "voice_guard_secret_key_123"

# Configure upload folder
UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Allowed file extensions
ALLOWED_EXTENSIONS = {'wav'}

def allowed_file(filename):
    """Check if the file has an allowed extension."""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/result', methods=['POST'])
def process():
    try:
        if 'file' not in request.files:
            flash("No file part in the request.")
            return redirect(url_for('index'))
        file = request.files['file']
        if file.filename == '':
            flash("No file selected.")
            return redirect(url_for('index'))
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(file_path)
            result = analyze_audio(file_path)
            # analyze_audio now returns a dict; extract the message for the template
            display_result = result.get("message", str(result)) if isinstance(result, dict) else str(result)
            return render_template('index.html', result=display_result)
        else:
            flash("Invalid file type. Only .wav files are allowed.")
            return redirect(url_for('index'))
    except Exception as e:
        print(f"Error processing file: {e}")
        flash("An error occurred while processing the file.")
        return redirect(url_for('index'))

@app.route('/predict', methods=['POST'])
def predict_api():
    try:
        if 'file' not in request.files:
            return {"error": "No file part in the request"}, 400

        file = request.files['file']

        if file.filename == '':
            return {"error": "No file selected"}, 400

        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(file_path)

            # Analyze the audio file
            result = analyze_audio(file_path)
            
            # analyze_audio now returns a dict: { label, confidence, message }
            if isinstance(result, dict):
                label = result.get("label", "error")
                confidence = result.get("confidence", 0.85)
                message = result.get("message", "")
            else:
                label = "real" if "real" in str(result).lower() else "fake"
                confidence = 0.85
                message = str(result)

            decision = "ALLOW" if label == "real" else "BLOCK"
            
            return {
                "decision": decision,
                "confidence": confidence,
                "reasons": [message],
                "model": "SVM-MFCC"
            }

        else:
            return {"error": "Invalid file type. Only .wav files are allowed"}, 400

    except Exception as e:
        print(f"Error processing file: {e}")
        return {"error": str(e)}, 500



@app.errorhandler(404)
def page_not_found(e):
    return render_template('404.html'), 404

if __name__ == '__main__':
    app.run(debug=True)