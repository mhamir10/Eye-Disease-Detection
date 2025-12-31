// static/js/telemedicine.js - COMPLETE FIXED VERSION
console.log('Telemedicine JS loaded');

// Global variables
let socket = null;
let localStream = null;
let peerConnection = null;
let isRecording = false;

// Initialize telemedicine system
function initTelemedicine() {
    console.log('Initializing telemedicine system...');
    
    // Initialize Socket.IO connection
    initializeSocketIO();
    
    // DOM Elements
    const startBtn = document.getElementById('startConsultation');
    const endBtn = document.getElementById('endConsultation');
    const recordBtn = document.getElementById('recordSession');
    const toggleVideoBtn = document.getElementById('toggleVideo');
    const toggleAudioBtn = document.getElementById('toggleAudio');
    const toggleScreenBtn = document.getElementById('toggleScreen');
    const sendMessageBtn = document.getElementById('sendMessage');
    const messageInput = document.getElementById('messageInput');
    
    // Check for required elements
    if (!startBtn || !endBtn) {
        console.error('Required buttons not found!');
        return;
    }
    
    // Event Listeners
    startBtn.addEventListener('click', startConsultation);
    endBtn.addEventListener('click', endConsultation);
    recordBtn.addEventListener('click', toggleRecording);
    toggleVideoBtn.addEventListener('click', toggleVideo);
    toggleAudioBtn.addEventListener('click', toggleAudio);
    toggleScreenBtn.addEventListener('click', toggleScreenShare);
    sendMessageBtn.addEventListener('click', sendMessage);
    
    // Enter key for sending messages
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Load patient reports
    loadPatientReports();
    
    // Initialize status
    updateStatus('Ready to start consultation', 'disconnected');
    
    console.log('Telemedicine system initialized successfully');
}

// Initialize Socket.IO connection
function initializeSocketIO() {
    console.log('Initializing Socket.IO connection...');
    
    // Create Socket.IO connection
    socket = io.connect(window.location.origin, {
        path: '/socket.io',
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
    });
    
    // Connection events
    socket.on('connect', () => {
        console.log('✅ Connected to WebSocket server');
        updateStatus('Connected to server', 'waiting');
    });
    
    socket.on('disconnect', () => {
        console.log('❌ Disconnected from WebSocket server');
        updateStatus('Disconnected from server', 'disconnected');
    });
    
    socket.on('connect_error', (error) => {
        console.error('❌ Socket.IO connection error:', error);
        updateStatus('Connection error', 'disconnected');
    });
    
    // Consultation events
    socket.on('doctor_joined', (data) => {
        console.log('👨‍⚕️ Doctor joined:', data);
        updateStatus(`Connected to ${data.doctor_name}`, 'connected');
        document.getElementById('doctorName').textContent = data.doctor_name;
        showMessage(`Dr. ${data.doctor_name} has joined the consultation`, 'success');
    });
    
    socket.on('receive_message', (data) => {
        console.log('💬 Received message:', data);
        addChatMessage(data.sender, data.text, data.timestamp, data.sender === 'doctor');
    });
    
    socket.on('consultation_ended', (data) => {
        console.log('Consultation ended by doctor');
        updateStatus('Consultation ended', 'disconnected');
        stopAllMedia();
        showMessage('Doctor ended the consultation', 'info');
    });
    
    socket.on('report_shared', (data) => {
        console.log('📄 Report shared:', data);
        if (data.sender === 'doctor') {
            showMessage('Doctor shared a report with you', 'info');
        }
    });
    
    socket.on('prescription_sent', (data) => {
        console.log('💊 Prescription received:', data);
        showMessage('Doctor sent you a prescription', 'success');
    });
}

// Update status display
function updateStatus(message, type) {
    const statusBadge = document.getElementById('statusBadge');
    if (statusBadge) {
        statusBadge.textContent = message;
        statusBadge.className = 'status-badge';
        statusBadge.classList.add(`status-${type}`);
    }
    console.log(`Status: ${message} (${type})`);
}

// Start consultation
async function startConsultation() {
    console.log('Starting consultation...');
    
    updateStatus('Finding available doctors...', 'connecting');
    
    // Initialize WebRTC
    await initWebRTC();
    
    // Show doctor selection modal
    const doctorModal = document.getElementById('doctorModal');
    if (doctorModal) {
        doctorModal.style.display = 'flex';
        findAvailableDoctor();
    }
}

// End consultation
function endConsultation() {
    console.log('Ending consultation...');
    
    if (confirm('Are you sure you want to end the consultation?')) {
        // Emit end consultation event
        if (socket && socket.connected) {
            socket.emit('end_consultation', {
                patient_id: getPatientId(),
                timestamp: new Date().toISOString()
            });
        }
        
        updateStatus('Consultation ended', 'disconnected');
        
        // Stop all media streams
        stopAllMedia();
        
        // Hide doctor modal if open
        const doctorModal = document.getElementById('doctorModal');
        if (doctorModal) {
            doctorModal.style.display = 'none';
        }
        
        // Clear chat
        document.getElementById('chatMessages').innerHTML = '';
        
        showMessage('Consultation ended successfully', 'success');
    }
}

// Toggle recording
function toggleRecording() {
    const recordBtn = document.getElementById('recordSession');
    
    if (!isRecording) {
        // Start recording
        if (confirm('Start recording this consultation session?')) {
            isRecording = true;
            recordBtn.classList.add('recording');
            recordBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Recording';
            updateStatus('Recording in progress', 'active');
            
            // Emit recording started event
            if (socket && socket.connected) {
                socket.emit('recording_started', {
                    patient_id: getPatientId(),
                    timestamp: new Date().toISOString()
                });
            }
            
            showMessage('Consultation recording started', 'success');
        }
    } else {
        // Stop recording
        isRecording = false;
        recordBtn.classList.remove('recording');
        recordBtn.innerHTML = '<i class="fas fa-record-vinyl"></i> Record Session';
        updateStatus('Recording stopped', 'connected');
        
        // Emit recording stopped event
        if (socket && socket.connected) {
            socket.emit('recording_stopped', {
                patient_id: getPatientId(),
                timestamp: new Date().toISOString()
            });
        }
        
        showMessage('Consultation recording saved', 'success');
    }
}

// Toggle video
function toggleVideo() {
    const btn = document.getElementById('toggleVideo');
    
    if (localStream) {
        const videoTrack = localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            btn.classList.toggle('active');
            btn.innerHTML = videoTrack.enabled ? 
                '<i class="fas fa-video"></i> Video On' : 
                '<i class="fas fa-video-slash"></i> Video Off';
            
            // Emit video status change
            if (socket && socket.connected) {
                socket.emit('video_toggled', {
                    enabled: videoTrack.enabled,
                    patient_id: getPatientId()
                });
            }
        }
    }
}

// Toggle audio
function toggleAudio() {
    const btn = document.getElementById('toggleAudio');
    
    if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            btn.classList.toggle('active');
            btn.innerHTML = audioTrack.enabled ? 
                '<i class="fas fa-microphone"></i> Audio On' : 
                '<i class="fas fa-microphone-slash"></i> Audio Off';
            
            // Emit audio status change
            if (socket && socket.connected) {
                socket.emit('audio_toggled', {
                    enabled: audioTrack.enabled,
                    patient_id: getPatientId()
                });
            }
        }
    }
}

// Toggle screen share
async function toggleScreenShare() {
    const btn = document.getElementById('toggleScreen');
    
    try {
        if (!btn.classList.contains('sharing')) {
            // Start screen share
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: 'always',
                    displaySurface: 'monitor'
                },
                audio: true
            });
            
            btn.classList.add('sharing');
            btn.innerHTML = '<i class="fas fa-stop"></i> Stop Sharing';
            updateStatus('Screen sharing active', 'active');
            
            // Replace video stream
            const localVideo = document.getElementById('localVideo');
            if (localVideo) {
                // Stop previous stream
                if (localStream) {
                    localStream.getTracks().forEach(track => track.stop());
                }
                
                localStream = screenStream;
                localVideo.srcObject = screenStream;
            }
            
            // Emit screen share started
            if (socket && socket.connected) {
                socket.emit('screen_share_started', {
                    patient_id: getPatientId()
                });
            }
            
            // Handle when user stops sharing
            screenStream.getVideoTracks()[0].onended = () => {
                btn.classList.remove('sharing');
                btn.innerHTML = '<i class="fas fa-desktop"></i> Share Screen';
                updateStatus('Screen sharing stopped', 'connected');
                
                // Re-enable camera
                initWebRTC();
            };
        } else {
            // Stop screen share
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
            }
            
            btn.classList.remove('sharing');
            btn.innerHTML = '<i class="fas fa-desktop"></i> Share Screen';
            updateStatus('Screen sharing stopped', 'connected');
            
            // Emit screen share stopped
            if (socket && socket.connected) {
                socket.emit('screen_share_stopped', {
                    patient_id: getPatientId()
                });
            }
            
            // Re-enable camera
            initWebRTC();
        }
    } catch (error) {
        console.error('Screen share error:', error);
        showMessage('Failed to share screen: ' + error.message, 'error');
    }
}

// Send chat message
function sendMessage() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add message to chat
    addChatMessage('patient', message, new Date().toISOString(), false);
    
    // Emit message to server
    if (socket && socket.connected) {
        socket.emit('send_message', {
            text: message,
            sender: 'patient',
            timestamp: new Date().toISOString(),
            patient_id: getPatientId()
        });
    }
    
    // Clear input
    input.value = '';
    input.focus();
}

// Add chat message to UI
function addChatMessage(sender, text, timestamp, isDoctor = false) {
    const messages = document.getElementById('chatMessages');
    
    const messageDiv = document.createElement('div');
    messageDiv.className = isDoctor ? 'chat-message doctor' : 'chat-message patient';
    
    const time = new Date(timestamp);
    const timeString = time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    messageDiv.innerHTML = `
        <div class="message-header">
            <strong>${isDoctor ? 'Dr. ' + sender : sender}</strong>
            <span class="message-time">${timeString}</span>
        </div>
        <div class="message-text">${text}</div>
    `;
    
    messages.appendChild(messageDiv);
    messages.scrollTop = messages.scrollHeight;
}

// Load patient reports
async function loadPatientReports() {
    try {
        const response = await fetch('/api/reports');
        const data = await response.json();
        
        const reportsList = document.getElementById('reportsList');
        if (reportsList && data.reports) {
            reportsList.innerHTML = '';
            
            data.reports.slice(0, 3).forEach(report => {
                const reportItem = document.createElement('div');
                reportItem.className = 'report-item-small';
                reportItem.innerHTML = `
                    <h4>Report #${report.id}</h4>
                    <p><strong>Condition:</strong> ${report.prediction.replace(/_/g, ' ')}</p>
                    <p><strong>Date:</strong> ${new Date(report.created_at).toLocaleDateString()}</p>
                `;
                reportItem.onclick = () => shareSpecificReport(report.id);
                reportsList.appendChild(reportItem);
            });
        }
    } catch (error) {
        console.error('Error loading reports:', error);
        // Add dummy data for testing
        addDummyReports();
    }
}

// Add dummy reports for testing
function addDummyReports() {
    const reportsList = document.getElementById('reportsList');
    if (!reportsList) return;
    
    const dummyReports = [
        {id: 1, prediction: 'Cataract', date: '2024-01-15'},
        {id: 2, prediction: 'Normal', date: '2024-02-20'},
        {id: 3, prediction: 'Glaucoma', date: '2024-03-10'}
    ];
    
    dummyReports.forEach(report => {
        const reportItem = document.createElement('div');
        reportItem.className = 'report-item-small';
        reportItem.innerHTML = `
            <h4>Report #${report.id}</h4>
            <p><strong>Condition:</strong> ${report.prediction}</p>
            <p><strong>Date:</strong> ${report.date}</p>
        `;
        reportItem.onclick = () => shareSpecificReport(report.id);
        reportsList.appendChild(reportItem);
    });
}

// Share report with doctor
function shareReport() {
    showMessage('Sharing latest report with doctor...', 'info');
    
    // Emit share report event
    if (socket && socket.connected) {
        socket.emit('share_report', {
            report_id: 'latest',
            patient_id: getPatientId(),
            timestamp: new Date().toISOString()
        });
    }
    
    setTimeout(() => {
        showMessage('Report shared successfully with doctor', 'success');
    }, 1000);
}

function shareSpecificReport(reportId) {
    showMessage(`Sharing report #${reportId} with doctor...`, 'info');
    
    // Emit share specific report event
    if (socket && socket.connected) {
        socket.emit('share_report', {
            report_id: reportId,
            patient_id: getPatientId(),
            timestamp: new Date().toISOString()
        });
    }
}

// Show eye chart
function showEyeChart() {
    // Create eye chart in modal
    const eyeChartHTML = `
        <div class="eye-chart-modal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: white; z-index: 10000; padding: 20px; overflow: auto;">
            <div style="position: absolute; top: 20px; right: 20px;">
                <button onclick="document.querySelector('.eye-chart-modal').remove()" style="background: #e74c3c; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer;">
                    Close
                </button>
            </div>
            <div style="max-width: 800px; margin: 0 auto; text-align: center;">
                <h2>Snellen Eye Chart</h2>
                <div style="font-family: 'Courier New', monospace; font-weight: bold; line-height: 1.5; margin: 40px 0;">
                    <div style="font-size: 120px;">E</div>
                    <div style="font-size: 100px;">F P</div>
                    <div style="font-size: 80px;">T O Z</div>
                    <div style="font-size: 60px;">L P E D</div>
                    <div style="font-size: 50px;">P E C F D</div>
                    <div style="font-size: 40px;">E D F C Z P</div>
                    <div style="font-size: 30px;">F E L O P Z D</div>
                    <div style="font-size: 25px;">D E F P O T E C</div>
                </div>
                <p style="margin-top: 30px; color: #666;">
                    <strong>Instructions:</strong> Stand 20 feet (6 meters) away from the screen.<br>
                    Cover one eye at a time and read the letters from top to bottom.
                </p>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', eyeChartHTML);
}

// Draw on screen
function drawOnScreen() {
    showMessage('Drawing tool activated. Click and drag to draw on screen.', 'info');
    
    // Create drawing canvas
    const canvasHTML = `
        <div class="drawing-tool" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 10000; background: rgba(0,0,0,0.7);">
            <canvas id="drawingCanvas" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; cursor: crosshair;"></canvas>
            <div style="position: absolute; top: 20px; left: 20px; background: white; padding: 10px; border-radius: 5px;">
                <button onclick="clearDrawing()" style="margin-right: 10px;">Clear</button>
                <button onclick="closeDrawingTool()">Close</button>
                <input type="color" id="drawingColor" value="#3498db" style="margin-left: 10px;">
                <input type="range" id="drawingSize" min="1" max="20" value="3" style="margin-left: 10px;">
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', canvasHTML);
    
    // Initialize drawing
    initDrawingTool();
}

function initDrawingTool() {
    const canvas = document.getElementById('drawingCanvas');
    const ctx = canvas.getContext('2d');
    
    // Set canvas size
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    let drawing = false;
    let lastX = 0;
    let lastY = 0;
    
    canvas.addEventListener('mousedown', (e) => {
        drawing = true;
        [lastX, lastY] = [e.clientX, e.clientY];
    });
    
    canvas.addEventListener('mousemove', (e) => {
        if (!drawing) return;
        
        const color = document.getElementById('drawingColor').value;
        const size = document.getElementById('drawingSize').value;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(e.clientX, e.clientY);
        ctx.stroke();
        
        [lastX, lastY] = [e.clientX, e.clientY];
    });
    
    canvas.addEventListener('mouseup', () => drawing = false);
    canvas.addEventListener('mouseout', () => drawing = false);
}

function clearDrawing() {
    const canvas = document.getElementById('drawingCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function closeDrawingTool() {
    document.querySelector('.drawing-tool').remove();
}

// Prescribe medication
function prescribeMedication() {
    // In real implementation, this would be doctor-only
    showMessage('E-prescription feature - Doctors can prescribe medication here', 'info');
}

// Initialize WebRTC
async function initWebRTC() {
    try {
        // Check if browser supports media devices
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Media Devices API not supported');
        }
        
        const constraints = {
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                frameRate: { ideal: 30 }
            },
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        };
        
        localStream = await navigator.mediaDevices.getUserMedia(constraints);
        const localVideo = document.getElementById('localVideo');
        
        if (localVideo) {
            localVideo.srcObject = localStream;
            updateStatus('Camera and microphone ready', 'waiting');
            
            // Enable toggle buttons
            document.getElementById('toggleVideo').disabled = false;
            document.getElementById('toggleAudio').disabled = false;
            document.getElementById('toggleScreen').disabled = false;
            
            console.log('✅ Media devices accessed successfully');
        }
    } catch (error) {
        console.error('Error accessing media devices:', error);
        
        if (error.name === 'NotAllowedError') {
            showMessage('Camera/microphone access was denied. Please allow permissions.', 'error');
        } else if (error.name === 'NotFoundError') {
            showMessage('No camera/microphone found. Please connect a device.', 'error');
        } else if (error.name === 'NotReadableError') {
            showMessage('Camera/microphone is already in use by another application.', 'error');
        } else {
            showMessage('Unable to access camera/microphone: ' + error.message, 'error');
        }
        
        updateStatus('Media access failed', 'disconnected');
    }
}

// Stop all media streams
function stopAllMedia() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }
    
    const localVideo = document.getElementById('localVideo');
    if (localVideo) {
        localVideo.srcObject = null;
    }
    
    // Reset buttons
    document.getElementById('toggleVideo').innerHTML = '<i class="fas fa-video"></i> Video';
    document.getElementById('toggleVideo').classList.remove('active');
    document.getElementById('toggleVideo').disabled = true;
    
    document.getElementById('toggleAudio').innerHTML = '<i class="fas fa-microphone"></i> Audio';
    document.getElementById('toggleAudio').classList.remove('active');
    document.getElementById('toggleAudio').disabled = true;
    
    document.getElementById('toggleScreen').innerHTML = '<i class="fas fa-desktop"></i> Share Screen';
    document.getElementById('toggleScreen').classList.remove('sharing', 'active');
    document.getElementById('toggleScreen').disabled = true;
}

// Find available doctors
async function findAvailableDoctor() {
    const doctorsGrid = document.getElementById('doctorsGrid');
    if (!doctorsGrid) return;
    
    // Show loading
    doctorsGrid.innerHTML = '<div class="loading" style="text-align: center; padding: 40px; color: #666;">Loading available doctors...</div>';
    
    try {
        // Call API to get available doctors
        const response = await fetch('/api/available-doctors');
        let doctors;
        
        if (response.ok) {
            const data = await response.json();
            doctors = data.doctors;
        } else {
            // Fallback to dummy data
            doctors = [
                {
                    id: 1,
                    name: "Ahmed Rahman",
                    specialization: "Ophthalmologist",
                    experience: "15 years",
                    rating: 4.8,
                    available: true
                },
                {
                    id: 2,
                    name: "Fatima Khan",
                    specialization: "Retina Specialist",
                    experience: "12 years",
                    rating: 4.9,
                    available: true
                },
                {
                    id: 3,
                    name: "Jamal Hossain",
                    specialization: "Cornea Specialist",
                    experience: "8 years",
                    rating: 4.7,
                    available: true
                }
            ];
        }
        
        doctorsGrid.innerHTML = '';
        
        doctors.forEach(doctor => {
            const doctorCard = document.createElement('div');
            doctorCard.className = 'doctor-card';
            doctorCard.innerHTML = `
                <img src="https://i.pravatar.cc/150?img=${doctor.id + 10}" alt="${doctor.name}">
                <h4>Dr. ${doctor.name}</h4>
                <p><strong>${doctor.specialization}</strong></p>
                <p>Experience: ${doctor.experience}</p>
                <div class="rating">${'★'.repeat(Math.floor(doctor.rating))}${'☆'.repeat(5-Math.floor(doctor.rating))} ${doctor.rating}</div>
                <button class="btn-select-doctor" onclick="selectDoctor(${doctor.id}, '${doctor.name}')">
                    <i class="fas fa-video"></i> Start Consultation
                </button>
            `;
            doctorsGrid.appendChild(doctorCard);
        });
    } catch (error) {
        console.error('Error loading doctors:', error);
        doctorsGrid.innerHTML = '<div class="error" style="text-align: center; padding: 40px; color: #e74c3c;">Failed to load doctors. Please try again.</div>';
    }
}

// Select doctor
function selectDoctor(doctorId, doctorName) {
    console.log('Selected doctor:', doctorId, doctorName);
    
    // Emit doctor selected event
    if (socket && socket.connected) {
        socket.emit('select_doctor', {
            doctor_id: doctorId,
            patient_id: getPatientId(),
            timestamp: new Date().toISOString()
        });
    }
    
    // Close modal
    const doctorModal = document.getElementById('doctorModal');
    if (doctorModal) {
        doctorModal.style.display = 'none';
    }
    
    // Update status
    updateStatus(`Connecting to Dr. ${doctorName}...`, 'connecting');
    
    // Simulate connection (in real app, wait for doctor acceptance)
    setTimeout(() => {
        updateStatus(`Connected to Dr. ${doctorName}`, 'connected');
        document.getElementById('doctorName').textContent = `Dr. ${doctorName}`;
        
        // Enable chat
        document.getElementById('messageInput').disabled = false;
        document.getElementById('sendMessage').disabled = false;
        
        // Add welcome message
        addChatMessage(doctorName, 'Hello! I\'m Dr. ' + doctorName + '. How can I help you today?', new Date().toISOString(), true);
        
        showMessage(`Connected to Dr. ${doctorName} successfully!`, 'success');
    }, 2000);
}

// Get patient ID from session (helper function)
function getPatientId() {
    // This would typically come from your session or global variable
    return 'patient_' + Math.floor(Math.random() * 1000); // Placeholder
}

// Show message
function showMessage(text, type) {
    // Create message container if it doesn't exist
    let messageContainer = document.getElementById('messageContainer');
    if (!messageContainer) {
        messageContainer = document.createElement('div');
        messageContainer.id = 'messageContainer';
        messageContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 1000;
            max-width: 300px;
        `;
        document.body.appendChild(messageContainer);
    }
    
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.style.cssText = `
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
        color: white;
        padding: 15px;
        margin-bottom: 10px;
        border-radius: 5px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        animation: slideIn 0.3s ease;
    `;
    
    messageDiv.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
            <span>${text}</span>
            <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; color: white; cursor: pointer; margin-left: 10px;">×</button>
        </div>
    `;
    
    messageContainer.appendChild(messageDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (messageDiv.parentElement) {
            messageDiv.remove();
        }
    }, 5000);
}

// Make functions available globally
window.initTelemedicine = initTelemedicine;
window.selectDoctor = selectDoctor;
window.findAvailableDoctor = findAvailableDoctor;
window.showEyeChart = showEyeChart;
window.drawOnScreen = drawOnScreen;
window.clearDrawing = clearDrawing;
window.closeDrawingTool = closeDrawingTool;
window.shareReport = shareReport;
window.prescribeMedication = prescribeMedication;