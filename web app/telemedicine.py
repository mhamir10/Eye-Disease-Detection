# Backend - telemedicine.py
from flask_socketio import SocketIO, emit
import uuid
from datetime import datetime

socketio = SocketIO(app)

# Store active consultations
active_consultations = {}

@app.route('/telemedicine')
def telemedicine_page():
    if 'patient_id' not in session:
        return redirect('/login')
    return render_template('telemedicine.html')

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

# WebSocket events
@socketio.on('connect', namespace='/patient')
def handle_patient_connect():
    patient_id = session.get('patient_id')
    emit('connected', {'patient_id': patient_id})

@socketio.on('join_room', namespace='/patient')
def handle_join_room(data):
    room = data['room_name']
    join_room(room)
    emit('room_joined', {'room': room})

@socketio.on('send_message', namespace='/patient')
def handle_patient_message(data):
    room = data['room_name']
    message = {
        'sender': 'patient',
        'text': data['text'],
        'timestamp': datetime.now().isoformat()
    }
    emit('receive_message', message, room=room)

@socketio.on('share_report', namespace='/patient')
def handle_share_report(data):
    room = data['room_name']
    report_id = data['report_id']
    report = get_report_by_id(report_id)
    
    emit('report_shared', {
        'report': report,
        'sender': 'patient'
    }, room=room)

# Doctor WebSocket namespace
@socketio.on('connect', namespace='/doctors')
def handle_doctor_connect():
    doctor_id = session.get('doctor_id')
    emit('connected', {'doctor_id': doctor_id})

@socketio.on('join_consultation', namespace='/doctors')
def handle_doctor_join(data):
    consultation_id = data['consultation_id']
    doctor_id = data['doctor_id']
    
    if consultation_id in active_consultations:
        room = active_consultations[consultation_id]['room_name']
        join_room(room)
        
        # Notify patient
        emit('doctor_joined', {
            'doctor_name': get_doctor_name(doctor_id),
            'doctor_specialization': get_doctor_specialization(doctor_id)
        }, room=room)
        
        # Send patient data to doctor
        emit('patient_data', {
            'patient_info': active_consultations[consultation_id]['patient_data'],
            'reports': active_consultations[consultation_id]['reports']
        })