
// static/js/voice.js
class VoiceNavigation {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        
        // Voice commands mapping
        this.commands = {
            'upload image': () => document.getElementById('fileInput').click(),
            'analyze image': () => analyzeImage(),
            'show reports': () => window.location.hash = '#reports',
            'show dashboard': () => window.location.href = '/dashboard',
            'find hospitals': () => document.getElementById('mapModal').style.display = 'block',
            'clear image': () => clearImage(),
            'help': () => this.showVoiceHelp(),
            'stop listening': () => this.stopListening()
        };
        
        this.initVoice();
    }
    
    initVoice() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            this.recognition.continuous = true;
            this.recognition.interimResults = false;
            this.recognition.lang = 'en-US';
            
            this.recognition.onresult = (event) => {
                const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
                this.processCommand(transcript);
            };
            
            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.showMessage(`Voice error: ${event.error}`, 'error');
            };
        }
    }
    
    toggleListening() {
        if (!this.recognition) {
            this.showMessage('Voice recognition not supported in your browser', 'error');
            return;
        }
        
        if (!this.isListening) {
            this.recognition.start();
            this.isListening = true;
            this.showMessage('Listening... Say "help" for commands', 'info');
            document.getElementById('voiceIndicator').style.display = 'block';
        } else {
            this.stopListening();
        }
    }
    
    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.isListening = false;
            this.showMessage('Voice navigation stopped', 'info');
            document.getElementById('voiceIndicator').style.display = 'none';
        }
    }
    
    processCommand(transcript) {
        console.log('Voice command:', transcript);
        
        // Find matching command
        for (const [command, action] of Object.entries(this.commands)) {
            if (transcript.includes(command)) {
                action();
                this.showMessage(`Executed: ${command}`, 'success');
                return;
            }
        }
        
        // Fuzzy matching for common phrases
        if (transcript.includes('what can i say')) {
            this.showVoiceHelp();
        } else if (transcript.includes('thank you')) {
            this.showMessage('You\'re welcome!', 'success');
        } else {
            this.showMessage(`Command not recognized: "${transcript}"`, 'warning');
        }
    }
    
    showVoiceHelp() {
        const helpText = `
            <h3>Available Voice Commands:</h3>
            <ul>
                <li>"Upload image" - Open file upload</li>
                <li>"Analyze image" - Start analysis</li>
                <li>"Show reports" - Go to reports section</li>
                <li>"Show dashboard" - Go to dashboard</li>
                <li>"Find hospitals" - Open hospital map</li>
                <li>"Clear image" - Clear current image</li>
                <li>"Help" - Show this help</li>
                <li>"Stop listening" - Turn off voice</li>
            </ul>
        `;
        
        // Create modal or use existing message system
        document.getElementById('voiceHelpModal').innerHTML = helpText;
        document.getElementById('voiceHelpModal').style.display = 'block';
    }
    
    showMessage(text, type) {
        // Use your existing message system
        if (window.showMessage) {
            window.showMessage(text, type);
        } else {
            alert(text);
        }
    }
}