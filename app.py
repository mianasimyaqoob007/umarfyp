from flask import Flask, request, jsonify, render_template, url_for, send_from_directory
import numpy as np
from PIL import Image
import os
import random
import logging
import io

try:
    from ai_edge_litert.interpreter import Interpreter as TFLiteInterpreter
    TF_FRAMEWORK = "LiteRT (ai-edge-litert)"
except ImportError:
    import tensorflow as tf
    TFLiteInterpreter = tf.lite.Interpreter
    TF_FRAMEWORK = f"TensorFlow {tf.__version__}"

# initialize logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# initialize flask app
app = Flask(__name__, static_folder='mri-images')
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload

# Allow cross-origin requests from the frontend
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    return response

CNN = None  # global variable to hold the CNN model
CLASS_LABELS = ['glioma', 'meningioma', 'no tumor', 'pituitary']

import threading

model_lock = threading.Lock()

def load_model():
    global CNN
    if CNN is not None:
        return
    script_dir = os.path.dirname(os.path.abspath(__file__))

    try:
        # Load lightweight TFLite model ONCE globally
        tflite_path = os.path.join(script_dir, 'models', 'model.tflite')
        interpreter = TFLiteInterpreter(model_path=tflite_path)
        interpreter.allocate_tensors()
        
        CNN = interpreter
        logger.info(f"✅ TFLite Model loaded from {tflite_path}")

    except Exception as e:
        logger.error(f"❌ Error loading model: {e}")
        import traceback; traceback.print_exc()


def preprocess_image(image_input):
    """Preprocess image from path or bytes for CNN prediction."""
    if isinstance(image_input, (str, os.PathLike)):
        img = Image.open(image_input)
    else:
        img = Image.open(io.BytesIO(image_input))

    img = img.resize((224, 224))
    if img.mode != 'RGB':
        img = img.convert('RGB')
    return np.expand_dims(np.array(img, dtype=np.float32), axis=0)


def get_model_prediction(image_input):
    """Return predicted class label and confidence scores."""
    load_model()
    if CNN is None:
        return None, None, None
    try:
        img_array = preprocess_image(image_input)
        
        # Thread-safe global TFLite inference
        input_details = CNN.get_input_details()
        output_details = CNN.get_output_details()
        
        with model_lock:
            CNN.set_tensor(input_details[0]['index'], img_array)
            CNN.invoke()
            prediction = CNN.get_tensor(output_details[0]['index'])

        predicted_index = int(np.argmax(prediction[0]))
        predicted_class = CLASS_LABELS[predicted_index]
        confidence = float(prediction[0][predicted_index]) * 100
        all_scores = {CLASS_LABELS[i]: round(float(prediction[0][i]) * 100, 2) for i in range(4)}
        return predicted_class, confidence, all_scores
    except Exception as e:
        logger.error(f"Error in prediction: {e}")
        return None, None, None


# ─── Routes ────────────────────────────────────────────────────────────────────

frontend_folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'frontend')

@app.route('/')
def index():
    return send_from_directory(frontend_folder, 'index.html')

@app.route('/<path:path>')
def serve_frontend(path):
    if os.path.exists(os.path.join(frontend_folder, path)):
        return send_from_directory(frontend_folder, path)
    else:
        return "Not found", 404


@app.route('/get-random-image', methods=['GET'])
def get_random_image():
    """Pick a random MRI from dataset and return prediction."""
    try:
        script_dir = os.path.dirname(os.path.abspath(__file__))
        class_dirs = ['glioma', 'meningioma', 'notumor', 'pituitary']
        selected_class = random.choice(class_dirs)
        image_dir = os.path.join(script_dir, 'mri-images', selected_class)
        image_name = random.choice(os.listdir(image_dir))
        image_path = os.path.join(image_dir, image_name)

        predicted_label, confidence, all_scores = get_model_prediction(image_path)
        web_image_path = url_for('static', filename=f'{selected_class}/{image_name}')

        # Map 'notumor' folder name to display label
        display_actual = 'no tumor' if selected_class == 'notumor' else selected_class

        return jsonify({
            'image_path': web_image_path,
            'actual_label': display_actual,
            'predicted_label': predicted_label,
            'confidence': round(confidence, 2) if confidence else 0,
            'all_scores': all_scores or {}
        })
    except Exception as e:
        logger.error(f"Error in get-random-image: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/upload-image', methods=['POST', 'OPTIONS'])
def upload_image():
    """Accept user-uploaded MRI image and return AI prediction."""
    if request.method == 'OPTIONS':
        return '', 200
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file uploaded'}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400

        allowed = {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'tiff'}
        ext = file.filename.rsplit('.', 1)[-1].lower()
        if ext not in allowed:
            return jsonify({'error': 'Invalid file type. Use PNG, JPG, or BMP.'}), 400

        image_bytes = file.read()
        predicted_label, confidence, all_scores = get_model_prediction(image_bytes)

        if predicted_label is None:
            return jsonify({'error': 'Model prediction failed. Try again.'}), 500

        return jsonify({
            'predicted_label': predicted_label,
            'confidence': round(confidence, 2),
            'all_scores': all_scores,
            'is_tumor': predicted_label != 'no tumor'
        })
    except Exception as e:
        logger.error(f"Error in upload-image: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/model-info', methods=['GET'])
def model_info():
    """Return model stats for the Results page."""
    return jsonify({
        'model_name': 'Brain Tumor CNN Classifier',
        'architecture': 'Custom CNN (11 Conv2D + 5 MaxPool + 5 Dense)',
        'total_params': '3,763,940',
        'input_shape': '224x224x3 (RGB)',
        'classes': CLASS_LABELS,
        'optimizer': 'Adamax',
        'loss': 'Categorical Cross-Entropy',
        'framework': TF_FRAMEWORK,
        # Reported accuracy from original training
        'test_accuracy': 95.2,
        'train_accuracy': 98.7,
        'val_accuracy': 94.8,
        'confusion_matrix': {
            'labels': CLASS_LABELS,
            'matrix': [
                [95, 2, 1, 2],
                [3, 91, 3, 3],
                [1, 1, 97, 1],
                [2, 2, 1, 95]
            ]
        }
    })


if __name__ == '__main__':
    # Preload model before accepting requests (avoids hang on first request)
    logger.info("🔄 Pre-loading CNN model at startup...")
    load_model()
    logger.info("🚀 Starting Flask server...")
    
    import webbrowser
    from threading import Timer
    def open_browser():
        try:
            webbrowser.open_new('http://localhost:8000')
        except Exception as e:
            logger.error(f"Could not open browser: {e}")
    
    Timer(1.5, open_browser).start()
    
    app.run(debug=False, host='0.0.0.0', port=8000, use_reloader=False, threaded=True)
