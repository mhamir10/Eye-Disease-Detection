from flask import Flask, render_template, request, jsonify, session, redirect, url_for, make_response
import numpy as np
import json
import os
from PIL import Image
import io
from datetime import datetime
from database import db
import traceback
import folium
from flask_socketio import SocketIO, emit
import uuid
from datetime import datetime

from collections import defaultdict
app = Flask(__name__)
app.secret_key = 'your-secret-key-here'
socketio = SocketIO(app)
active_consultations = {}

# Add this dictionary to store active consultations
active_consultations = {}
connected_users = {}

# WebSocket events
@socketio.on('connect')
def handle_connect():
    """Handle new WebSocket connection"""
    print(f"✅ Client connected: {request.sid}")
    
@socketio.on('disconnect')
def handle_disconnect():
    """Handle WebSocket disconnection"""
    print(f"❌ Client disconnected: {request.sid}")
    
    # Remove from connected users
    for user_type, users in connected_users.items():
        if request.sid in users:
            del users[request.sid]
            break
    
    # Remove from active consultations
    for consultation_id, consultation in list(active_consultations.items()):
        if consultation.get('patient_sid') == request.sid or consultation.get('doctor_sid') == request.sid:
            # Notify other party
            other_sid = consultation.get('doctor_sid') if consultation.get('patient_sid') == request.sid else consultation.get('patient_sid')
            if other_sid:
                socketio.emit('consultation_ended', {
                    'message': 'Other party disconnected',
                    'timestamp': datetime.now().isoformat()
                }, room=other_sid)
            
            # Remove consultation
            del active_consultations[consultation_id]
            break

@socketio.on('select_doctor')
def handle_select_doctor(data):
    """Handle patient selecting a doctor"""
    try:
        consultation_id = str(uuid.uuid4())
        patient_id = data.get('patient_id')
        doctor_id = data.get('doctor_id')
        
        # Create consultation
        active_consultations[consultation_id] = {
            'patient_id': patient_id,
            'doctor_id': doctor_id,
            'patient_sid': request.sid,
            'doctor_sid': None,  # Will be set when doctor joins
            'status': 'waiting_for_doctor',
            'start_time': datetime.now(),
            'room_name': f'consultation_{consultation_id}'
        }
        
        # Join consultation room
        socketio.join_room(active_consultations[consultation_id]['room_name'])
        
        # Emit back to patient
        socketio.emit('consultation_created', {
            'consultation_id': consultation_id,
            'room_name': active_consultations[consultation_id]['room_name'],
            'message': 'Waiting for doctor to join...'
        }, room=request.sid)
        
        print(f"👨‍⚕️ Consultation created: {consultation_id}")
        
    except Exception as e:
        print(f"❌ Error in select_doctor: {e}")
        socketio.emit('error', {'message': 'Failed to create consultation'}, room=request.sid)

@socketio.on('join_consultation')
def handle_join_consultation(data):
    """Handle doctor joining a consultation"""
    try:
        consultation_id = data.get('consultation_id')
        doctor_id = data.get('doctor_id')
        
        if consultation_id in active_consultations:
            consultation = active_consultations[consultation_id]
            
            # Update consultation
            consultation['doctor_sid'] = request.sid
            consultation['status'] = 'active'
            consultation['doctor_join_time'] = datetime.now()
            
            # Join the room
            socketio.join_room(consultation['room_name'])
            
            # Get patient info (from session)
            patient_info = {
                'patient_id': consultation['patient_id'],
                'patient_name': session.get('patient_name', 'Patient'),
                'patient_email': session.get('patient_email', '')
            }
            
            # Notify doctor
            socketio.emit('consultation_joined', {
                'consultation_id': consultation_id,
                'patient_info': patient_info,
                'message': 'Connected to patient'
            }, room=request.sid)
            
            # Notify patient
            socketio.emit('doctor_joined', {
                'doctor_id': doctor_id,
                'doctor_name': f"Doctor {doctor_id}",  # Replace with actual doctor name
                'doctor_specialization': 'Ophthalmologist',
                'message': 'Doctor has joined the consultation'
            }, room=consultation['patient_sid'])
            
            print(f"👨‍⚕️ Doctor {doctor_id} joined consultation: {consultation_id}")
            
    except Exception as e:
        print(f"❌ Error in join_consultation: {e}")
        socketio.emit('error', {'message': 'Failed to join consultation'}, room=request.sid)

@socketio.on('send_message')
def handle_send_message(data):
    """Handle chat messages"""
    try:
        text = data.get('text')
        sender = data.get('sender')
        consultation_id = data.get('consultation_id')
        
        if consultation_id in active_consultations:
            consultation = active_consultations[consultation_id]
            
            message_data = {
                'text': text,
                'sender': sender,
                'timestamp': datetime.now().isoformat(),
                'consultation_id': consultation_id
            }
            
            # Broadcast to room
            socketio.emit('receive_message', message_data, room=consultation['room_name'])
            
            print(f"💬 Message in {consultation_id}: {sender}: {text}")
            
    except Exception as e:
        print(f"❌ Error in send_message: {e}")

@socketio.on('share_report')
def handle_share_report(data):
    """Handle sharing reports"""
    try:
        report_id = data.get('report_id')
        sender = data.get('sender')
        consultation_id = data.get('consultation_id')
        
        if consultation_id in active_consultations:
            consultation = active_consultations[consultation_id]
            
            # Get report data from database
            report_data = {
                'report_id': report_id,
                'shared_by': sender,
                'timestamp': datetime.now().isoformat()
            }
            
            # Emit to room
            socketio.emit('report_shared', report_data, room=consultation['room_name'])
            
            print(f"📄 Report shared in {consultation_id}: {report_id}")
            
    except Exception as e:
        print(f"❌ Error in share_report: {e}")

@socketio.on('end_consultation')
def handle_end_consultation(data):
    """Handle ending a consultation"""
    try:
        consultation_id = data.get('consultation_id')
        
        if consultation_id in active_consultations:
            consultation = active_consultations[consultation_id]
            
            # Notify both parties
            socketio.emit('consultation_ended', {
                'message': 'Consultation ended',
                'timestamp': datetime.now().isoformat(),
                'ended_by': data.get('ended_by', 'system')
            }, room=consultation['room_name'])
            
            # Clean up
            del active_consultations[consultation_id]
            
            print(f"🛑 Consultation ended: {consultation_id}")
            
    except Exception as e:
        print(f"❌ Error in end_consultation: {e}")

@socketio.on('video_toggled')
def handle_video_toggled(data):
    """Handle video toggle events"""
    try:
        consultation_id = data.get('consultation_id')
        enabled = data.get('enabled')
        
        if consultation_id in active_consultations:
            # Forward to other party
            socketio.emit('video_status_changed', {
                'enabled': enabled,
                'timestamp': datetime.now().isoformat()
            }, room=active_consultations[consultation_id]['room_name'])
            
    except Exception as e:
        print(f"❌ Error in video_toggled: {e}")

@socketio.on('audio_toggled')
def handle_audio_toggled(data):
    """Handle audio toggle events"""
    try:
        consultation_id = data.get('consultation_id')
        enabled = data.get('enabled')
        
        if consultation_id in active_consultations:
            # Forward to other party
            socketio.emit('audio_status_changed', {
                'enabled': enabled,
                'timestamp': datetime.now().isoformat()
            }, room=active_consultations[consultation_id]['room_name'])
            
    except Exception as e:
        print(f"❌ Error in audio_toggled: {e}")

# Configuration
IMG_SIZE = (224, 224)  # VGG16 expects 224x224 input
UPLOAD_FOLDER = 'static/uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def load_eye_disease_model():
    """Load the best available model"""
    notebooks_dir = r"D:\university\thesisproject\eye disease ditection\notebooks"
    
    print(f"🔍 Looking for models in: {notebooks_dir}")
    
    # List all model files
    print("📂 Available model files:")
    model_files = []
    for file in os.listdir(notebooks_dir):
        if file.endswith('.h5') or file.endswith('.keras') or file.endswith('.pth'):
            full_path = os.path.join(notebooks_dir, file)
            size_mb = os.path.getsize(full_path) / (1024 * 1024)
            print(f"  📄 {file} ({size_mb:.1f} MB)")
            model_files.append(full_path)
    
    if not model_files:
        raise FileNotFoundError("No model files found")
    
    # Load class names
    class_names_path = os.path.join(notebooks_dir, 'saved_models', 'class_names.json')
    if os.path.exists(class_names_path):
        with open(class_names_path, "r") as f:
            CLASS_NAMES = json.load(f)
        print(f"✅ Loaded {len(CLASS_NAMES)} class names from JSON")
        print(f"📊 Classes: {CLASS_NAMES}")
    else:
        # Try to find class names file
        for file in os.listdir(notebooks_dir):
            if 'class' in file.lower() and file.endswith('.json'):
                with open(os.path.join(notebooks_dir, file), "r") as f:
                    CLASS_NAMES = json.load(f)
                print(f"✅ Loaded {len(CLASS_NAMES)} class names from {file}")
                break
        else:
            # Default to 12 classes to match your actual model
            CLASS_NAMES = [
                'Cataract', 'Diabetic Retinopathy', 'Glaucoma', 'Normal',
                'Age-related Macular Degeneration', 'Hypertensive Retinopathy',
                'Myopia', 'Other diseases', 'Pathological Myopia', 
                'Posterior Vitreous Detachment', 'Retinal Detachment', 'Uveitis'
            ]
            print(f"⚠️  Using default class names (12 classes)")
    
    # Try loading PyTorch models first (since you have .pth)
    for model_path in model_files:
        if model_path.endswith('.pth'):
            file_size = os.path.getsize(model_path) / (1024 * 1024)
            if file_size < 1:  # Skip files smaller than 1 MB (likely corrupted)
                print(f"⚠️  Skipping {os.path.basename(model_path)} - size too small ({file_size:.1f} MB)")
                continue
            print(f"\n🧠 Attempting to load PyTorch model: {os.path.basename(model_path)} ({file_size:.1f} MB)")
            try:
                return load_pytorch_model(model_path, CLASS_NAMES)
            except Exception as e:
                print(f"❌ Failed to load PyTorch model: {e}")
                continue
    
    # Try loading Keras models if PyTorch fails
    for model_path in model_files:
        if model_path.endswith('.h5') or model_path.endswith('.keras'):
            file_size = os.path.getsize(model_path) / (1024 * 1024)
            if file_size < 1:  # Skip empty/corrupted files
                print(f"⚠️  Skipping {os.path.basename(model_path)} - size too small ({file_size:.1f} MB)")
                continue
            print(f"\n🧠 Attempting to load Keras model: {os.path.basename(model_path)} ({file_size:.1f} MB)")
            try:
                return load_keras_model(model_path, CLASS_NAMES)
            except Exception as e:
                print(f"❌ Failed to load {model_path}: {e}")
                continue
    
    # If no model works
    print("\n❌ Could not load any models")
    print("💡 Will use dummy model for testing")
    raise ImportError("No suitable model could be loaded")

def load_pytorch_model(model_path, class_names):
    """Load PyTorch model - Custom VGG16 architecture"""
    try:
        import torch
        import torch.nn as nn
        import torchvision.transforms as transforms
        from torchvision import models
        
        print(f"🔧 Loading PyTorch model from: {model_path}")
        
        # Determine device (GPU if available, otherwise CPU)
        device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"⚙️  Using device: {device}")
        
        # Try loading the model
        try:
            # Try to load the checkpoint
            checkpoint = torch.load(model_path, map_location=device)
            print(f"✅ Checkpoint loaded. Type: {type(checkpoint)}")
            
            # Check what's in the checkpoint
            if isinstance(checkpoint, dict):
                print(f"📊 Checkpoint keys: {list(checkpoint.keys())}")
                if 'state_dict' in checkpoint:
                    print(f"📊 State dict keys (first 5): {list(checkpoint['state_dict'].keys())[:5]}")
            
            # Create custom VGG16 with YOUR architecture
            print("🔧 Creating custom VGG16 architecture (1024 hidden units)...")
            
            # Create base VGG16
            model = models.vgg16(pretrained=False)
            
            # YOUR CUSTOM ARCHITECTURE: 4096 -> 1024 -> 12 classes
            # Modify the classifier to match your architecture
            model.classifier = nn.Sequential(
                nn.Linear(512 * 7 * 7, 4096),  # First layer (from features to 4096)
                nn.ReLU(True),
                nn.Dropout(p=0.5),
                nn.Linear(4096, 1024),  # YOUR ARCHITECTURE: 4096 -> 1024
                nn.ReLU(True),
                nn.Dropout(p=0.5),
                nn.Linear(1024, len(class_names))  # Output layer: 1024 -> 12 classes
            )
            
            # Load the state dict
            if isinstance(checkpoint, dict):
                if 'state_dict' in checkpoint:
                    model.load_state_dict(checkpoint['state_dict'])
                    print("✅ Loaded from 'state_dict' key")
                elif 'model_state_dict' in checkpoint:
                    model.load_state_dict(checkpoint['model_state_dict'])
                    print("✅ Loaded from 'model_state_dict' key")
                else:
                    # Try to load directly assuming checkpoint is the state dict
                    model.load_state_dict(checkpoint)
                    print("✅ Loaded checkpoint directly as state dict")
            else:
                # If checkpoint is not a dict, it might be the model itself
                model = checkpoint
                print("✅ Checkpoint is the model itself")
                
        except Exception as e:
            print(f"❌ Error loading model: {e}")
            
            # Try one more approach - inspect checkpoint structure
            print("\n🔍 Inspecting checkpoint structure...")
            if isinstance(checkpoint, dict):
                for key, value in checkpoint.items():
                    if hasattr(value, 'shape'):
                        print(f"  {key}: shape={value.shape}")
                    else:
                        print(f"  {key}: type={type(value)}")
            
            raise
        
        model = model.to(device)
        model.eval()  # Set to evaluation mode
        
        # Define preprocessing transform for VGG16
        transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        
        def preprocess_image(img):
            """Preprocess image for PyTorch VGG16 model"""
            if img.mode != 'RGB':
                img = img.convert('RGB')
            img = img.resize((224, 224))
            img_tensor = transform(img)
            img_tensor = img_tensor.unsqueeze(0)  # Add batch dimension
            return img_tensor.to(device)
        
        print(f"📊 Custom VGG16 model loaded for {len(class_names)} classes")
        print(f"📊 Classifier structure: 4096 -> 1024 -> {len(class_names)}")
        print(f"📊 Device: {device}")
        
        return model, preprocess_image, class_names, 'pytorch'
        
    except ImportError:
        print("❌ PyTorch is not installed. Please install: pip install torch torchvision")
        raise
    except Exception as e:
        print(f"❌ Error loading PyTorch model: {e}")
        raise

def load_keras_model(model_path, class_names):
    """Load Keras/TensorFlow model"""
    try:
        from tensorflow.keras.models import load_model
        from tensorflow.keras.preprocessing import image
        from tensorflow.keras.applications.vgg16 import preprocess_input
        
        print(f"🔧 Loading Keras model from: {model_path}")
        
        # Load the model
        model = load_model(model_path)
        print("✅ Keras model loaded successfully")
        
        # Print model summary
        print(f"📊 Model input shape: {model.input_shape}")
        print(f"📊 Model output shape: {model.output_shape}")
        print(f"📊 Number of layers: {len(model.layers)}")
        
        # Check if it's a VGG16-based model
        is_vgg16 = any('vgg16' in layer.name.lower() for layer in model.layers)
        if is_vgg16:
            print("🎯 Detected VGG16-based architecture")
        
        def preprocess_image(img):
            """Preprocess image for the model"""
            if img.mode != 'RGB':
                img = img.convert('RGB')
            img = img.resize((224, 224))
            img_array = image.img_to_array(img)
            img_array = np.expand_dims(img_array, axis=0)
            
            # Use VGG16 preprocessing if it's a VGG16 model
            if is_vgg16:
                img_array = preprocess_input(img_array)
            else:
                # Otherwise use standard normalization
                img_array = img_array / 255.0
            
            return img_array
        
        return model, preprocess_image, class_names, 'keras'
        
    except ImportError:
        print("❌ TensorFlow/Keras is not installed")
        raise
    except Exception as e:
        print(f"❌ Error loading Keras model: {e}")
        raise

# Load the model
print("=" * 50)
print("🚀 Starting Eye Disease Detection App")
print("=" * 50)

try:
    model, preprocess_image_func, CLASS_NAMES, model_type = load_eye_disease_model()
    print(f"✅ Model loaded successfully (type: {model_type})")
    print(f"✅ Class names: {CLASS_NAMES}")
    print(f"✅ Number of classes: {len(CLASS_NAMES)}")
except Exception as e:
    print(f"❌ Error loading model: {e}")
    print("⚠️  Creating dummy model for testing")
    # Create dummy model for testing - use 12 classes to match your actual model
    CLASS_NAMES = [
        'Cataract', 'Diabetic Retinopathy', 'Glaucoma', 'Normal',
        'Age-related Macular Degeneration', 'Hypertensive Retinopathy',
        'Myopia', 'Other diseases', 'Pathological Myopia', 
        'Posterior Vitreous Detachment', 'Retinal Detachment', 'Uveitis'
    ]
    model_type = 'dummy'
    
    def preprocess_image_func(img):
        if img.mode != 'RGB':
            img = img.convert('RGB')
        img = img.resize(IMG_SIZE)
        # Return random values for dummy model
        return np.random.randn(1, 224, 224, 3) * 0.1 + 0.5
    
    model = None

print("=" * 50)

# ========== PREDICTION FUNCTION ==========

def predict_with_model(image):
    """Make prediction with the loaded model"""
    if model_type == 'dummy' or model is None:
        # Dummy predictions
        predictions = np.random.rand(len(CLASS_NAMES))
        predictions = predictions / predictions.sum()  # Normalize to sum to 1
    elif model_type == 'pytorch':
        import torch
        import torch.nn.functional as F
        
        with torch.no_grad():
            output = model(image)
            probabilities = F.softmax(output, dim=1)
            predictions = probabilities[0].cpu().numpy()
    else:  # keras
        predictions = model.predict(image, verbose=0)[0]
    
    return predictions

# ========== ROUTE SEQUENCE ==========

@app.route('/')
def index():
    """Redirect to login page as first page"""
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    """Login page - first page users see"""
    # If user is already logged in, redirect to dashboard
    if 'patient_id' in session:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        try:
            # Handle both form data and JSON
            if request.is_json:
                data = request.get_json()
                email = data.get('email')
                password = data.get('password')
            else:
                email = request.form.get('email')
                password = request.form.get('password')
            
            print(f"🔐 Login attempt for: {email}")
            
            if not email or not password:
                return jsonify({'success': False, 'message': 'Email and password are required'})
            
            patient = db.authenticate_patient(email, password)
            if patient:
                session['patient_id'] = patient['id']
                session['patient_name'] = f"{patient['first_name']} {patient['last_name']}"
                session['patient_email'] = patient['email']
                return jsonify({'success': True, 'message': 'Login successful!'})
            else:
                return jsonify({'success': False, 'message': 'Invalid email or password'})
        
        except Exception as e:
            print(f"💥 Login error: {str(e)}")
            return jsonify({'success': False, 'message': f'Login failed: {str(e)}'})
    
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    """Registration page"""
    # If user is already logged in, redirect to dashboard
    if 'patient_id' in session:
        return redirect(url_for('dashboard'))
        
    if request.method == 'POST':
        try:
            # Get JSON data from request
            data = request.get_json()
            print("📨 Registration data received:", data)
            
            if not data:
                return jsonify({'success': False, 'message': 'No data received'})
            
            email = data.get('email')
            password = data.get('password')
            first_name = data.get('firstName')
            last_name = data.get('lastName')
            phone = data.get('phone')
            dob = data.get('dob')
            gender = data.get('gender')
            
            # Validate required fields
            if not all([email, password, first_name, last_name]):
                return jsonify({
                    'success': False, 
                    'message': 'All required fields must be filled'
                })
            
            print(f"👤 Creating patient: {first_name} {last_name} ({email})")
            
            # Create patient in database
            patient_id = db.create_patient(
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                phone=phone,
                date_of_birth=dob,
                gender=gender
            )
            
            if patient_id:
                print(f"✅ Patient created successfully with ID: {patient_id}")
                return jsonify({
                    'success': True, 
                    'message': 'Registration successful! You can now login.'
                })
            else:
                return jsonify({
                    'success': False, 
                    'message': 'Email already exists or registration failed.'
                })
                
        except Exception as e:
            print(f"💥 Registration error: {str(e)}")
            return jsonify({
                'success': False, 
                'message': f'Registration failed: {str(e)}'
            })
    
    return render_template('register.html')

@app.route('/dashboard')
def dashboard():
    """Main dashboard after login"""
    if 'patient_id' not in session:
        return redirect(url_for('login'))
    
    # Get patient reports
    reports = db.get_patient_reports(session['patient_id'])
    
    # Get some stats for dashboard
    total_reports = len(reports)
    recent_reports = reports[:5]  # Last 5 reports
    
    return render_template('dashboard.html', 
                         patient_name=session['patient_name'],
                         patient_email=session['patient_email'],
                         reports=recent_reports,
                         total_reports=total_reports)

@app.route('/analyze')
def analyze_page():
    """Analysis page (protected)"""
    if 'patient_id' not in session:
        return redirect(url_for('login'))
    
    return render_template('index.html', patient_name=session['patient_name'])

@app.route('/reports')
def reports_page():
    """Reports history page (protected)"""
    if 'patient_id' not in session:
        return redirect(url_for('login'))
    
    reports = db.get_patient_reports(session['patient_id'])
    return render_template('reports.html', 
                         patient_name=session['patient_name'],
                         reports=reports)


@app.route('/api/reports')
def api_get_reports():
    """Get all reports for the logged-in user"""
    if 'patient_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        reports = db.get_patient_reports(session['patient_id'])
        
        # Format reports for the frontend
        formatted_reports = []
        for report in reports:
            # Convert all_predictions if it's a string
            all_predictions = report.get('all_predictions')
            if isinstance(all_predictions, str):
                try:
                    all_predictions = json.loads(all_predictions)
                except:
                    all_predictions = {}
            
            formatted_report = {
                'id': report.get('id'),
                'prediction': report.get('prediction', 'Unknown'),
                'confidence': report.get('confidence', 0),
                'filename': report.get('filename'),
                'original_filename': report.get('original_filename'),
                'created_at': report.get('created_at').strftime('%Y-%m-%d %H:%M') if hasattr(report.get('created_at'), 'strftime') else str(report.get('created_at')),
                'all_predictions': all_predictions
            }
            formatted_reports.append(formatted_report)
        
        return jsonify({
            'success': True,
            'reports': formatted_reports
        })
        
    except Exception as e:
        print(f"💥 Error getting reports: {str(e)}")
        return jsonify({'success': False, 'message': f'Error loading reports: {str(e)}'})

@app.route('/api/reports/<int:report_id>')
def api_get_report(report_id):
    """Return JSON for a specific report belonging to the logged-in user"""
    print(f"API: request for report {report_id} (session patient_id={session.get('patient_id')})")

    if 'patient_id' not in session:
        print("API: unauthorized access to report", report_id)
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    try:
        report = db.get_report_by_id(report_id, session['patient_id'])
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"API: error fetching report {report_id}: {e}")
        return jsonify({'success': False, 'message': 'Server error fetching report'}), 500

    if not report:
        print(f"API: report {report_id} not found for patient {session['patient_id']}")
        return jsonify({'success': False, 'message': 'Report not found'}), 404

    print(f"API: found report {report_id} for patient {session['patient_id']}")

    # Sanitize and format the report fields for JSON
    try:
        # Convert all_predictions if it's a string
        all_predictions = report.get('all_predictions')
        if isinstance(all_predictions, str):
            try:
                all_predictions = json.loads(all_predictions)
            except Exception:
                all_predictions = {}

        # Ensure numeric types are plain python floats (in case DB returns Decimal)
        from decimal import Decimal
        def _convert_vals(obj):
            if isinstance(obj, dict):
                return {k: _convert_vals(v) for k, v in obj.items()}
            if isinstance(obj, list):
                return [_convert_vals(v) for v in obj]
            if isinstance(obj, Decimal):
                return float(obj)
            return obj

        all_predictions = _convert_vals(all_predictions or {})

        # created_at
        created_at = report.get('created_at')
        if not isinstance(created_at, str):
            try:
                created_at = created_at.strftime('%Y-%m-%d %H:%M') if created_at else None
            except Exception:
                created_at = str(created_at)

        formatted = {
            'id': report.get('id'),
            'prediction': report.get('prediction') or 'Unknown',
            'confidence': float(report.get('confidence')) if report.get('confidence') is not None else None,
            'filename': report.get('filename'),
            'original_filename': report.get('original_filename'),
            'created_at': created_at,
            'all_predictions': all_predictions,
        }

        # Build public image URL
        image_url = url_for('static', filename=f'uploads/{formatted["filename"]}') if formatted.get('filename') else None
        formatted['image_url'] = image_url

        return jsonify({'success': True, 'report': formatted})
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"API: error preparing report {report_id} for JSON: {e}")
        return jsonify({'success': False, 'message': 'Server error preparing report data'}), 500


@app.route('/api/reports/<int:report_id>/download')
def api_download_report(report_id):
    """Return a ZIP (report.json + image) for the requested report"""
    if 'patient_id' not in session:
        print(f"API download: unauthenticated request for report {report_id}")
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401

    report = db.get_report_by_id(report_id, session['patient_id'])
    if not report:
        print(f"API download: report {report_id} not found for patient {session.get('patient_id')}")
        return jsonify({'success': False, 'message': 'Report not found'}), 404

    # Build a rich payload for the report
    try:
        all_predictions = report.get('all_predictions')
        if isinstance(all_predictions, str):
            try:
                all_predictions = json.loads(all_predictions)
            except Exception:
                all_predictions = {}
    except Exception:
        all_predictions = {}

    payload = {
        'id': report.get('id'),
        'patient_id': session.get('patient_id'),
        'prediction': report.get('prediction'),
        'confidence': report.get('confidence'),
        'all_predictions': all_predictions,
        'filename': report.get('filename'),
        'original_filename': report.get('original_filename'),
        'created_at': report.get('created_at').strftime('%Y-%m-%d %H:%M') if hasattr(report.get('created_at'), 'strftime') else str(report.get('created_at'))
    }

    # Create a ZIP in memory containing report.json and the image (when available)
    try:
        import zipfile
        from io import BytesIO
        from decimal import Decimal

        zip_buffer = BytesIO()
        with zipfile.ZipFile(zip_buffer, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
            # Add JSON
            # Convert Decimal objects (from DB) to floats so JSON serialization works
            def convert_decimals(obj):
                if isinstance(obj, dict):
                    return {k: convert_decimals(v) for k, v in obj.items()}
                if isinstance(obj, list):
                    return [convert_decimals(v) for v in obj]
                if isinstance(obj, Decimal):
                    return float(obj)
                return obj

            safe_payload = convert_decimals(payload)
            zf.writestr('report.json', json.dumps(safe_payload, ensure_ascii=False, indent=2))

            # Add image if it exists on disk
            image_path = report.get('image_path') or None
            if image_path:
                # If path is relative to project, make absolute
                if not os.path.isabs(image_path):
                    image_path = os.path.join(os.getcwd(), image_path)
                if os.path.exists(image_path):
                    try:
                        zf.write(image_path, arcname=os.path.join('images', os.path.basename(image_path)))
                    except Exception as e:
                        print(f"Warning: could not add image to ZIP: {e}")

        zip_buffer.seek(0)
        response = make_response(zip_buffer.read())
        response.headers.set('Content-Type', 'application/zip')
        response.headers.set('Content-Disposition', f'attachment; filename=eyesight_report_{report_id}.zip')
        return response
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"API download error for report {report_id}: {e}")
        return jsonify({'success': False, 'message': f'Server error preparing download: {str(e)}'}), 500

@app.route('/profile')
def profile_page():
    """User profile page with medical data"""
    if 'patient_id' not in session:
        return redirect(url_for('login'))
    
    try:
        # Get complete patient profile from database
        patient_profile = db.get_patient_profile(session['patient_id'])
        
        if not patient_profile:
            # If no profile exists, create a basic structure with session data
            patient_profile = {
                'first_name': session.get('patient_name', '').split(' ')[0] if ' ' in session.get('patient_name', '') else session.get('patient_name', ''),
                'last_name': session.get('patient_name', '').split(' ')[1] if ' ' in session.get('patient_name', '') else '',
                'email': session.get('patient_email', ''),
                'phone': '',
                'date_of_birth': '',
                'gender': '',
                'blood_type': '',
                'address': '',
                'emergency_contact_name': '',
                'emergency_contact_phone': '',
                'emergency_contact_relationship': '',
                'insurance_provider': '',
                'insurance_policy_number': '',
                'insurance_group_number': '',
                'medical_history': [],
                'medications': [],
                'eye_health': None
            }
        
        print(f"✅ Profile data loaded: {patient_profile['first_name']} {patient_profile['last_name']}")
        
        return render_template('profile.html', profile=patient_profile)
        
    except Exception as e:
        print(f"💥 Error in profile route: {str(e)}")
        # Fallback to basic profile data
        basic_profile = {
            'first_name': session.get('patient_name', '').split(' ')[0] if ' ' in session.get('patient_name', '') else session.get('patient_name', ''),
            'last_name': session.get('patient_name', '').split(' ')[1] if ' ' in session.get('patient_name', '') else '',
            'email': session.get('patient_email', ''),
            'phone': '',
            'date_of_birth': '',
            'gender': '',
            'blood_type': '',
            'address': '',
            'emergency_contact_name': '',
            'emergency_contact_phone': '',
            'emergency_contact_relationship': '',
            'insurance_provider': '',
            'insurance_policy_number': '',
            'insurance_group_number': '',
            'medical_history': [],
            'medications': [],
            'eye_health': None
        }
        return render_template('profile.html', profile=basic_profile)

@app.route('/logout')
def logout():
    """Logout user"""
    session.clear()
    return redirect(url_for('login'))

@app.route('/forgotpassword')
def forgot_password():
    """Forgot password page"""
    # If user is already logged in, redirect to dashboard
    if 'patient_id' in session:
        return redirect(url_for('dashboard'))
    return render_template('forgotpassword.html')

# ========== PROFILE API ROUTES ==========

@app.route('/api/update_profile', methods=['POST'])
def update_profile():
    """Update patient profile"""
    if 'patient_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    try:
        data = request.get_json()
        patient_id = session['patient_id']
        
        print(f"🔧 Received update request for patient {patient_id}")
        print(f"🔧 Data received: {data}")
        
        success_messages = []
        
        # Update basic profile info
        if 'basic_info' in data:
            print(f"🔧 Updating basic info: {data['basic_info']}")
            success = db.update_patient_profile(patient_id, data['basic_info'])
            if success:
                success_messages.append("Personal information updated")
            else:
                return jsonify({'success': False, 'message': 'Failed to update profile information'})
        
        # Update eye health
        if 'eye_health' in data:
            print(f"🔧 Updating eye health: {data['eye_health']}")
            success = db.update_patient_eye_health(patient_id, data['eye_health'])
            if success:
                success_messages.append("Eye health information updated")
            else:
                return jsonify({'success': False, 'message': 'Failed to update eye health information'})
        
        # Update medical history (if provided)
        if 'medical_history' in data:
            print(f"🔧 Updating medical history: {data['medical_history']}")
            success = db.update_medical_history(patient_id, data['medical_history'])
            if success:
                success_messages.append("Medical history updated")
            else:
                return jsonify({'success': False, 'message': 'Failed to update medical history'})
        
        # Update medications (if provided)
        if 'medications' in data:
            print(f"🔧 Updating medications: {data['medications']}")
            success = db.update_medications(patient_id, data['medications'])
            if success:
                success_messages.append("Medications updated")
            else:
                return jsonify({'success': False, 'message': 'Failed to update medications'})
        
        # Create success message
        if success_messages:
            message = "Profile updated successfully! " + ", ".join(success_messages)
        else:
            message = "No changes were made"
            
        return jsonify({'success': True, 'message': message})
        
    except Exception as e:
        print(f"💥 Error updating profile: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'message': f'Error updating profile: {str(e)}'})

@app.route('/api/get_profile')
def get_profile():
    """Get patient profile data"""
    if 'patient_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    try:
        patient_profile = db.get_patient_profile(session['patient_id'])
        if patient_profile:
            return jsonify({'success': True, 'profile': patient_profile})
        else:
            # Return basic profile structure if no profile exists
            basic_profile = {
                'first_name': session.get('patient_name', '').split(' ')[0] if ' ' in session.get('patient_name', '') else session.get('patient_name', ''),
                'last_name': session.get('patient_name', '').split(' ')[1] if ' ' in session.get('patient_name', '') else '',
                'email': session.get('patient_email', ''),
                'phone': '',
                'date_of_birth': '',
                'gender': '',
                'blood_type': '',
                'address': '',
                'emergency_contact_name': '',
                'emergency_contact_phone': '',
                'emergency_contact_relationship': '',
                'insurance_provider': '',
                'insurance_policy_number': '',
                'insurance_group_number': '',
                'medical_history': [],
                'medications': [],
                'eye_health': None
            }
            return jsonify({'success': True, 'profile': basic_profile})
            
    except Exception as e:
        print(f"💥 Error getting profile: {str(e)}")
        return jsonify({'success': False, 'message': f'Error getting profile: {str(e)}'})

# ========== DEBUG ROUTES ==========

@app.route('/debug_profile')
def debug_profile():
    """Debug route to check profile data"""
    if 'patient_id' not in session:
        return "Not logged in"
    
    patient_id = session['patient_id']
    profile = db.get_patient_profile(patient_id)
    
    debug_info = {
        'session_patient_id': patient_id,
        'session_patient_name': session.get('patient_name'),
        'session_patient_email': session.get('patient_email'),
        'profile_from_db': profile,
        'profile_type': type(profile)
    }
    
    return jsonify(debug_info)

@app.route('/api/test_update', methods=['POST'])
def test_update():
    """Test endpoint for profile updates"""
    if 'patient_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    try:
        data = request.get_json()
        print(f"🔧 Test endpoint received: {data}")
        return jsonify({'success': True, 'message': 'Test successful', 'received_data': data})
    except Exception as e:
        return jsonify({'success': False, 'message': f'Test failed: {str(e)}'})


@app.route('/heatmap')
def disease_heatmap():
    # Collect anonymous location data from reports
    reports = db.session.query(Report).all()
    
    # Group by location and disease
    heatmap_data = defaultdict(lambda: defaultdict(int))
    
    for report in reports:
        if report.patient_location:  # Add location field to Report model
            heatmap_data[report.patient_location][report.prediction] += 1
    
    # Create interactive map
    m = folium.Map(location=[23.6850, 90.3563], zoom_start=7)  # Bangladesh center
    
    # Add heatmap layer
    from folium.plugins import HeatMap
    
    heat_data = []
    for location, diseases in heatmap_data.items():
        lat, lng = get_coordinates(location)  # Function to convert location to lat/lng
        total_cases = sum(diseases.values())
        heat_data.append([lat, lng, total_cases])
    
    HeatMap(heat_data, radius=15, blur=10).add_to(m)
    
    # Save and return
    m.save('templates/heatmap.html')
    return render_template('heatmap.html')

@app.route('/telemedicine')
def telemedicine_page():
    """Telemedicine consultation page"""
    if 'patient_id' not in session:
        return redirect(url_for('login'))
    
    # Get patient data for the consultation
    patient_profile = db.get_patient_profile(session['patient_id'])
    
    return render_template('telemedicine.html', 
                         patient_name=session['patient_name'],
                         patient_email=session['patient_email'],
                         patient_profile=patient_profile)

@app.route('/api/start_consultation', methods=['POST'])
def start_consultation():
    patient_id = session.get('patient_id')
    consultation_id = str(uuid.uuid4())
    
    # Create consultation session
    active_consultations[consultation_id] = {
        'patient_id': patient_id,
        'doctor_id': None,
        'status': 'waiting',
        'start_time': datetime.now(),
        'room_name': f'consultation_{consultation_id}',
        'patient_data': get_patient_data(patient_id),
        'reports': get_patient_reports(patient_id)
    }
    
    # Notify available doctors via WebSocket
    socketio.emit('new_consultation', {
        'consultation_id': consultation_id,
        'patient_name': session.get('patient_name'),
        'condition': active_consultations[consultation_id]['reports'][-1]['prediction'] if active_consultations[consultation_id]['reports'] else 'Unknown'
    }, namespace='/doctors')
    
    return jsonify({
        'success': True,
        'consultation_id': consultation_id,
        'room_name': active_consultations[consultation_id]['room_name']
    })

@app.route('/api/join_consultation/<consultation_id>')
def join_consultation(consultation_id):
    if consultation_id in active_consultations:
        doctor_id = request.args.get('doctor_id')
        active_consultations[consultation_id]['doctor_id'] = doctor_id
        active_consultations[consultation_id]['status'] = 'active'
        
        return jsonify({
            'success': True,
            'room_name': active_consultations[consultation_id]['room_name']
        })
    return jsonify({'success': False, 'error': 'Consultation not found'})

@app.route('/api/available-doctors')
def get_available_doctors():
    """Get list of available doctors (dummy data for now)"""
    if 'patient_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    # This would come from your database in a real application
    doctors = [
        {
            'id': 1,
            'name': 'Ahmed Rahman',
            'specialization': 'Ophthalmologist',
            'experience': '15 years',
            'rating': 4.8,
            'available': True,
            'languages': ['English', 'Bengali'],
            'consultation_fee': '$50',
            'avg_response_time': '2 minutes'
        },
        {
            'id': 2,
            'name': 'Fatima Khan',
            'specialization': 'Retina Specialist',
            'experience': '12 years',
            'rating': 4.9,
            'available': True,
            'languages': ['English', 'Bengali', 'Hindi'],
            'consultation_fee': '$60',
            'avg_response_time': '3 minutes'
        },
        {
            'id': 3,
            'name': 'Jamal Hossain',
            'specialization': 'Cornea Specialist',
            'experience': '8 years',
            'rating': 4.7,
            'available': True,
            'languages': ['English', 'Bengali'],
            'consultation_fee': '$45',
            'avg_response_time': '5 minutes'
        }
    ]
    
    return jsonify({'success': True, 'doctors': doctors})

# ========== PREDICTION ROUTE ==========

@app.route('/predict', methods=['POST'])
def predict():
    """Analyze image (protected)"""
    if 'patient_id' not in session:
        return jsonify({'error': 'Please login to analyze images'})
    
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file uploaded'})
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'})
        
        if file and allowed_file(file.filename):
            # Read and preprocess image
            img = Image.open(io.BytesIO(file.read()))
            
            # Preprocess the image
            processed_image = preprocess_image_func(img)
            
            # Make prediction based on model type
            if model_type == 'pytorch':
                import torch
                import torch.nn.functional as F
                
                with torch.no_grad():  # Disable gradient calculation
                    # Forward pass
                    output = model(processed_image)
                    
                    # Apply softmax to get probabilities
                    probabilities = F.softmax(output, dim=1)
                    
                    # Convert to numpy array
                    predictions = probabilities[0].cpu().numpy()
                    
                print(f"🔍 Predictions shape: {predictions.shape}")
                print(f"🔍 Predictions: {predictions}")
                
            elif model_type == 'keras':
                predictions = model.predict(processed_image, verbose=0)[0]
            else:  # dummy
                predictions = np.random.rand(len(CLASS_NAMES))
                predictions = predictions / predictions.sum()
            
            # Get the predicted class and confidence
            predicted_class_idx = np.argmax(predictions)
            confidence = float(predictions[predicted_class_idx])
            
            # Get class name
            if predicted_class_idx < len(CLASS_NAMES):
                predicted_class = CLASS_NAMES[predicted_class_idx]
            else:
                predicted_class = f"Unknown_Class_{predicted_class_idx}"
            
            # Prepare all predictions dictionary
            all_predictions = {}
            for i, prob in enumerate(predictions):
                if i < len(CLASS_NAMES):
                    class_name = CLASS_NAMES[i]
                else:
                    class_name = f"Class_{i}"
                all_predictions[class_name] = round(float(prob) * 100, 2)
            
            # Debug: Print top predictions
            print(f"🎯 Top prediction: {predicted_class} ({confidence*100:.2f}%)")
            sorted_preds = sorted(all_predictions.items(), key=lambda x: x[1], reverse=True)[:3]
            print(f"🏆 Top 3 predictions: {sorted_preds}")
            
            # Save file and report to database
            filename = f"report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            img.save(file_path)
            
            # Save report to database
            report_id = db.save_report(
                patient_id=session['patient_id'],
                filename=filename,
                original_filename=file.filename,
                prediction=predicted_class,
                confidence=round(confidence * 100, 2),
                all_predictions=all_predictions,
                image_path=file_path
            )
            
            response = {
                'prediction': predicted_class,
                'confidence': round(confidence * 100, 2),
                'all_predictions': all_predictions,
                'report_id': report_id,
                'message': 'Analysis completed successfully!'
            }
            
            return jsonify(response)
        else:
            return jsonify({'error': 'Invalid file type. Please upload an image.'})
    
    except Exception as e:
        print(f"💥 Error in predict route: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Prediction failed: {str(e)}'})

def allowed_file(filename):
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'bmp'}
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)