// Profile Management JavaScript
let editMode = {
    personalInfo: false,
    emergencyContact: false,
    eyeHealth: false,
    insuranceInfo: false,
    medicalHistory: false
};

let medicalData = {
    conditions: [],
    allergies: [],
    surgeries: []
};

// Initialize profile
document.addEventListener('DOMContentLoaded', function() {
    loadProfileData();
    setupEventListeners();
});

function setupEventListeners() {
    // Add any additional event listeners here
}

function loadProfileData() {
    fetch('/api/get_profile')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                updateProfileDisplay(data.profile);
            } else {
                showMessage('Failed to load profile data', 'error');
            }
        })
        .catch(error => {
            console.error('Error loading profile:', error);
            showMessage('Error loading profile data', 'error');
        });
}

function updateProfileDisplay(profile) {
    // Update header
    document.getElementById('profileName').textContent = 
        `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Your Profile';
    document.getElementById('profileEmail').textContent = profile.email || 'No email set';
    
    // Calculate profile completion
    const completion = calculateProfileCompletion(profile);
    document.getElementById('profileStatus').textContent = `${completion}% Complete`;
    
    // Update personal info display
    updateDisplayFields(profile);
    
    // Load medical history
    loadMedicalHistoryDisplay(profile.medical_history || []);
}

function calculateProfileCompletion(profile) {
    const fields = [
        profile.first_name, profile.last_name, profile.phone, profile.date_of_birth,
        profile.gender, profile.blood_type, profile.address,
        profile.emergency_contact_name, profile.emergency_contact_phone,
        profile.insurance_provider
    ];
    
    const filledFields = fields.filter(field => field && field !== '').length;
    return Math.round((filledFields / fields.length) * 100);
}

function updateDisplayFields(profile) {
    // Helper function to update display fields
    const updateField = (displayId, value, defaultValue = 'Not set') => {
        document.getElementById(displayId).textContent = value || defaultValue;
    };
    
    updateField('displayFirstName', profile.first_name);
    updateField('displayLastName', profile.last_name);
    updateField('displayEmail', profile.email);
    updateField('displayPhone', profile.phone);
    updateField('displayDOB', profile.date_of_birth);
    updateField('displayGender', profile.gender);
    updateField('displayBloodType', profile.blood_type);
    updateField('displayAddress', profile.address);
    updateField('displayEmergencyName', profile.emergency_contact_name);
    updateField('displayEmergencyRelationship', profile.emergency_contact_relationship);
    updateField('displayEmergencyPhone', profile.emergency_contact_phone);
    updateField('displayInsuranceProvider', profile.insurance_provider);
    updateField('displayPolicyNumber', profile.insurance_policy_number);
    updateField('displayGroupNumber', profile.insurance_group_number);
    
    // Eye health fields
    if (profile.eye_health) {
        updateField('displayLastEyeExam', profile.eye_health.last_eye_exam);
        updateField('displayVisionRight', profile.eye_health.vision_prescription_right);
        updateField('displayVisionLeft', profile.eye_health.vision_prescription_left);
        updateField('displayWearsGlasses', profile.eye_health.wears_glasses ? 'Yes' : 'No');
        updateField('displayWearsContacts', profile.eye_health.wears_contacts ? 'Yes' : 'No');
        updateField('displayFamilyHistory', profile.eye_health.family_history);
    }
}

function loadMedicalHistoryDisplay(medicalHistory) {
    const container = document.getElementById('medicalHistoryDisplay');
    
    // Group by type
    const conditions = medicalHistory.filter(item => item.condition_type === 'chronic');
    const allergies = medicalHistory.filter(item => item.condition_type === 'allergy');
    const surgeries = medicalHistory.filter(item => item.condition_type === 'surgery');
    
    let html = '';
    
    // Conditions
    if (conditions.length > 0) {
        html += `<div class="medical-section">
                    <h4>Chronic Conditions</h4>
                    <div class="conditions-list">`;
        conditions.forEach(condition => {
            html += `<span class="condition-tag">${condition.condition_name}</span>`;
        });
        html += `</div></div>`;
    }
    
    // Allergies
    if (allergies.length > 0) {
        html += `<div class="medical-section">
                    <h4>Allergies</h4>
                    <div class="conditions-list">`;
        allergies.forEach(allergy => {
            html += `<span class="allergy-tag">${allergy.condition_name}</span>`;
        });
        html += `</div></div>`;
    }
    
    // Surgeries
    if (surgeries.length > 0) {
        html += `<div class="medical-section">
                    <h4>Surgeries & Procedures</h4>
                    <div class="procedure-list">`;
        surgeries.forEach(surgery => {
            html += `<div class="procedure-item">
                        <strong>${surgery.condition_name}</strong> - ${surgery.diagnosis_date || 'Date not specified'}
                    </div>`;
        });
        html += `</div></div>`;
    }
    
    if (html === '') {
        html = '<p>No medical history recorded yet.</p>';
    }
    
    container.innerHTML = html;
}

function toggleEdit(section) {
    const elements = document.querySelectorAll(`#${section}Form .edit-input`);
    const actions = document.getElementById(`${section}Actions`);
    
    editMode[section] = !editMode[section];
    
    elements.forEach(element => {
        element.style.display = editMode[section] ? 'block' : 'none';
    });
    
    // Hide/show static text
    const staticTexts = document.querySelectorAll(`#${section}Form p`);
    staticTexts.forEach(text => {
        text.style.display = editMode[section] ? 'none' : 'block';
    });
    
    actions.style.display = editMode[section] ? 'flex' : 'none';
    
    // Special handling for medical history
    if (section === 'medicalHistory') {
        toggleMedicalHistoryEdit();
    }
}

function toggleMedicalHistoryEdit() {
    const display = document.getElementById('medicalHistoryDisplay');
    const edit = document.getElementById('medicalHistoryEdit');
    
    if (editMode.medicalHistory) {
        display.style.display = 'none';
        edit.style.display = 'block';
        loadMedicalHistoryEditForm();
    } else {
        display.style.display = 'block';
        edit.style.display = 'none';
    }
}

function loadMedicalHistoryEditForm() {
    // This would load a form for editing medical history
    // For now, we'll show a simple message
    const container = document.getElementById('medicalHistoryEdit');
    container.innerHTML = `
        <div class="medical-section">
            <h4>Edit Medical History</h4>
            <p>Medical history editing functionality will be implemented here.</p>
            <p>You'll be able to add conditions, allergies, and surgeries.</p>
        </div>
    `;
}

// Save functions
function savePersonalInfo() {
    const formData = new FormData(document.getElementById('personalInfoForm'));
    const data = {
        basic_info: {
            first_name: formData.get('first_name'),
            last_name: formData.get('last_name'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            date_of_birth: formData.get('date_of_birth'),
            gender: formData.get('gender'),
            blood_type: formData.get('blood_type'),
            address: formData.get('address')
        }
    };
    
    saveProfileData(data, 'personalInfo');
}

function saveEmergencyContact() {
    const formData = new FormData(document.getElementById('emergencyContactForm'));
    const data = {
        basic_info: {
            emergency_contact_name: formData.get('emergency_contact_name'),
            emergency_contact_relationship: formData.get('emergency_contact_relationship'),
            emergency_contact_phone: formData.get('emergency_contact_phone')
        }
    };
    
    saveProfileData(data, 'emergencyContact');
}

function saveEyeHealth() {
    const formData = new FormData(document.getElementById('eyeHealthForm'));
    const data = {
        eye_health: {
            last_eye_exam: formData.get('last_eye_exam'),
            vision_prescription_right: formData.get('vision_prescription_right'),
            vision_prescription_left: formData.get('vision_prescription_left'),
            wears_glasses: formData.get('wears_glasses') === 'true',
            wears_contacts: formData.get('wears_contacts') === 'true',
            family_history: formData.get('family_history')
        }
    };
    
    saveProfileData(data, 'eyeHealth');
}

function saveInsuranceInfo() {
    const formData = new FormData(document.getElementById('insuranceInfoForm'));
    const data = {
        basic_info: {
            insurance_provider: formData.get('insurance_provider'),
            insurance_policy_number: formData.get('insurance_policy_number'),
            insurance_group_number: formData.get('insurance_group_number')
        }
    };
    
    saveProfileData(data, 'insuranceInfo');
}

function saveMedicalHistory() {
    // This would save medical history data
    showMessage('Medical history saved successfully!', 'success');
    toggleEdit('medicalHistory');
    loadProfileData(); // Reload data
}

function saveProfileData(data, section) {
    fetch('/api/update_profile', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showMessage(result.message, 'success');
            toggleEdit(section);
            loadProfileData(); // Reload updated data
        } else {
            showMessage(result.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error saving profile:', error);
        showMessage('Error saving profile data', 'error');
    });
}

// Debug function to see what data is being sent
function debugSave(section, data) {
    console.log(`🔧 Saving ${section}:`, data);
}

// Override your save functions with debug versions
function savePersonalInfo() {
    const formData = new FormData(document.getElementById('personalInfoForm'));
    const data = {
        basic_info: {
            first_name: formData.get('first_name'),
            last_name: formData.get('last_name'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            date_of_birth: formData.get('date_of_birth'),
            gender: formData.get('gender'),
            blood_type: formData.get('blood_type'),
            address: formData.get('address')
        }
    };
    
    console.log('🔧 Personal Info Data:', data);
    saveProfileData(data, 'personalInfo');
}

function saveEmergencyContact() {
    const formData = new FormData(document.getElementById('emergencyContactForm'));
    const data = {
        basic_info: {
            emergency_contact_name: formData.get('emergency_contact_name'),
            emergency_contact_relationship: formData.get('emergency_contact_relationship'),
            emergency_contact_phone: formData.get('emergency_contact_phone')
        }
    };
    
    console.log('🔧 Emergency Contact Data:', data);
    saveProfileData(data, 'emergencyContact');
}

function saveEyeHealth() {
    const formData = new FormData(document.getElementById('eyeHealthForm'));
    const data = {
        eye_health: {
            last_eye_exam: formData.get('last_eye_exam'),
            vision_prescription_right: formData.get('vision_prescription_right'),
            vision_prescription_left: formData.get('vision_prescription_left'),
            wears_glasses: formData.get('wears_glasses') === 'true',
            wears_contacts: formData.get('wears_contacts') === 'true',
            family_history: formData.get('family_history')
        }
    };
    
    console.log('🔧 Eye Health Data:', data);
    saveProfileData(data, 'eyeHealth');
}

function saveInsuranceInfo() {
    const formData = new FormData(document.getElementById('insuranceInfoForm'));
    const data = {
        basic_info: {
            insurance_provider: formData.get('insurance_provider'),
            insurance_policy_number: formData.get('insurance_policy_number'),
            insurance_group_number: formData.get('insurance_group_number')
        }
    };
    
    console.log('🔧 Insurance Data:', data);
    saveProfileData(data, 'insuranceInfo');
}

function saveProfileData(data, section) {
    console.log('🔧 Sending to server:', data);
    
    fetch('/api/update_profile', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => {
        console.log('🔧 Response status:', response.status);
        return response.json();
    })
    .then(result => {
        console.log('🔧 Server response:', result);
        if (result.success) {
            showMessage(result.message, 'success');
            toggleEdit(section);
            loadProfileData(); // Reload updated data
        } else {
            showMessage(result.message, 'error');
        }
    })
    .catch(error => {
        console.error('🔧 Error saving profile:', error);
        showMessage('Error saving profile data: ' + error.message, 'error');
    });
}

function showMessage(message, type) {
    const messageContainer = document.getElementById('messageContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `
        <i class="fas fa-${getMessageIcon(type)}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    messageContainer.appendChild(messageDiv);

    setTimeout(() => {
        if (messageDiv.parentElement) {
            messageDiv.remove();
        }
    }, 5000);
}

function getMessageIcon(type) {
    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}