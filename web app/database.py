import mysql.connector
from mysql.connector import Error
import json
from datetime import datetime
import hashlib

class Database:
    def __init__(self):
        self.host = 'localhost'
        self.user = 'root'
        self.password = ''  # Your MySQL password (default is empty for XAMPP)
        self.database = 'eyesight_ai'
        self.connection = None
        self.connect()

    def connect(self):
        """Establish database connection"""
        try:
            self.connection = mysql.connector.connect(
                host=self.host,
                user=self.user,
                password=self.password,
                database=self.database
            )
            print("✅ Connected to MySQL database successfully!")
            return True
        except Error as e:
            print(f"❌ Error connecting to MySQL database: {e}")
            return False

    def get_connection(self):
        """Get database connection, reconnect if necessary"""
        try:
            if self.connection is None or not self.connection.is_connected():
                self.connect()
            return self.connection
        except Error:
            return self.connect()

    def hash_password(self, password):
        """Hash password using SHA-256"""
        return hashlib.sha256(password.encode()).hexdigest()

    def create_patient(self, email, password, first_name, last_name, phone=None, date_of_birth=None, gender=None):
        """Create a new patient in the database"""
        try:
            conn = self.get_connection()
            if not conn:
                return None

            cursor = conn.cursor()
            
            # Check if email already exists
            cursor.execute("SELECT id FROM patients WHERE email = %s", (email,))
            if cursor.fetchone():
                print("❌ Email already exists")
                return None

            # Hash password
            hashed_password = self.hash_password(password)
            
            # Insert new patient
            insert_query = """
            INSERT INTO patients (email, password, first_name, last_name, phone, date_of_birth, gender)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """
            
            cursor.execute(insert_query, (
                email, hashed_password, first_name, last_name, 
                phone, date_of_birth, gender
            ))
            
            patient_id = cursor.lastrowid
            conn.commit()
            cursor.close()
            
            print(f"✅ Patient created with ID: {patient_id}")
            return patient_id
            
        except Error as e:
            print(f"❌ Error creating patient: {e}")
            return None

    def authenticate_patient(self, email, password):
        """Authenticate patient login"""
        try:
            conn = self.get_connection()
            if not conn:
                return None

            cursor = conn.cursor(dictionary=True)
            hashed_password = self.hash_password(password)
            
            cursor.execute(
                "SELECT id, email, first_name, last_name FROM patients WHERE email = %s AND password = %s",
                (email, hashed_password)
            )
            
            patient = cursor.fetchone()
            cursor.close()
            
            return patient
            
        except Error as e:
            print(f"❌ Error authenticating patient: {e}")
            return None

    def save_report(self, patient_id, filename, original_filename, prediction, confidence, all_predictions, image_path):
        """Save analysis report to database"""
        try:
            conn = self.get_connection()
            if not conn:
                return None

            cursor = conn.cursor()
            
            insert_query = """
            INSERT INTO reports (patient_id, filename, original_filename, prediction, confidence, all_predictions, image_path)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """
            
            cursor.execute(insert_query, (
                patient_id, filename, original_filename, prediction, 
                confidence, json.dumps(all_predictions), image_path
            ))
            
            report_id = cursor.lastrowid
            conn.commit()
            cursor.close()
            
            print(f"✅ Report saved with ID: {report_id}")
            return report_id
            
        except Error as e:
            print(f"❌ Error saving report: {e}")
            return None

    def get_patient_reports(self, patient_id, limit=10):
        """Get patient's analysis reports"""
        try:
            conn = self.get_connection()
            if not conn:
                return []

            cursor = conn.cursor(dictionary=True)
            
            cursor.execute("""
                SELECT id, filename, original_filename, prediction, confidence, 
                       all_predictions, image_path, created_at
                FROM reports 
                WHERE patient_id = %s 
                ORDER BY created_at DESC 
                LIMIT %s
            """, (patient_id, limit))
            
            reports = cursor.fetchall()
            
            # Convert JSON strings back to Python objects
            for report in reports:
                if report['all_predictions']:
                    report['all_predictions'] = json.loads(report['all_predictions'])
            
            cursor.close()
            return reports
            
        except Error as e:
            print(f"❌ Error getting patient reports: {e}")
            return []

    def get_report_by_id(self, report_id, patient_id):
        """Get specific report by ID"""
        try:
            conn = self.get_connection()
            if not conn:
                return None

            cursor = conn.cursor(dictionary=True)
            
            cursor.execute("""
                SELECT id, filename, original_filename, prediction, confidence, 
                       all_predictions, image_path, created_at
                FROM reports 
                WHERE id = %s AND patient_id = %s
            """, (report_id, patient_id))
            
            report = cursor.fetchone()
            
            if report and report['all_predictions']:
                report['all_predictions'] = json.loads(report['all_predictions'])
            
            cursor.close()
            return report
            
        except Error as e:
            print(f"❌ Error getting report: {e}")
            return None

    # ========== PROFILE MANAGEMENT METHODS ==========

    def get_patient_profile(self, patient_id):
        """Get complete patient profile"""
        try:
            conn = self.get_connection()
            if not conn:
                return None

            cursor = conn.cursor(dictionary=True)
            
            # Get basic patient info
            cursor.execute("""
                SELECT id, email, first_name, last_name, phone, date_of_birth, 
                       gender, blood_type, address, emergency_contact_name,
                       emergency_contact_phone, emergency_contact_relationship,
                       insurance_provider, insurance_policy_number, insurance_group_number
                FROM patients 
                WHERE id = %s
            """, (patient_id,))
            
            patient = cursor.fetchone()
            
            if patient:
                # Get medical history
                try:
                    cursor.execute("""
                        SELECT condition_name, condition_type, diagnosis_date, notes
                        FROM patient_medical_history 
                        WHERE patient_id = %s
                        ORDER BY condition_type, diagnosis_date DESC
                    """, (patient_id,))
                    patient['medical_history'] = cursor.fetchall()
                except Error as e:
                    print(f"⚠️ No medical history found: {e}")
                    patient['medical_history'] = []
                
                # Get medications
                try:
                    cursor.execute("""
                        SELECT medication_name, dosage, frequency, start_date, end_date, prescribed_by
                        FROM patient_medications 
                        WHERE patient_id = %s 
                        ORDER BY start_date DESC
                    """, (patient_id,))
                    patient['medications'] = cursor.fetchall()
                except Error as e:
                    print(f"⚠️ No medications found: {e}")
                    patient['medications'] = []
                
                # Get eye health
                try:
                    cursor.execute("""
                        SELECT last_eye_exam, vision_prescription_right, vision_prescription_left,
                               wears_glasses, wears_contacts, family_history
                        FROM patient_eye_health 
                        WHERE patient_id = %s
                    """, (patient_id,))
                    patient['eye_health'] = cursor.fetchone()
                except Error as e:
                    print(f"⚠️ No eye health data found: {e}")
                    patient['eye_health'] = None
            
            cursor.close()
            return patient
            
        except Error as e:
            print(f"❌ Error getting patient profile: {e}")
            return None

    def update_patient_profile(self, patient_id, profile_data):
        """Update patient profile data with better error handling"""
        try:
            conn = self.get_connection()
            if not conn:
                return False

            cursor = conn.cursor()
            
            print(f"🔧 Updating profile for patient {patient_id}")
            print(f"🔧 Profile data: {profile_data}")
            
            # Build dynamic update query to handle missing fields
            update_fields = []
            update_values = []
            
            # Map field names to their values
            field_mapping = {
                'first_name': profile_data.get('first_name'),
                'last_name': profile_data.get('last_name'),
                'phone': profile_data.get('phone'),
                'date_of_birth': profile_data.get('date_of_birth'),
                'gender': profile_data.get('gender'),
                'blood_type': profile_data.get('blood_type'),
                'address': profile_data.get('address'),
                'emergency_contact_name': profile_data.get('emergency_contact_name'),
                'emergency_contact_phone': profile_data.get('emergency_contact_phone'),
                'emergency_contact_relationship': profile_data.get('emergency_contact_relationship'),
                'insurance_provider': profile_data.get('insurance_provider'),
                'insurance_policy_number': profile_data.get('insurance_policy_number'),
                'insurance_group_number': profile_data.get('insurance_group_number')
            }
            
            # Only include fields that have values
            for field, value in field_mapping.items():
                if value is not None and value != '':
                    update_fields.append(f"{field} = %s")
                    update_values.append(value)
            
            # If no fields to update, return True
            if not update_fields:
                print("🔧 No fields to update")
                return True
            
            # Add updated_at timestamp
            update_fields.append("updated_at = CURRENT_TIMESTAMP")
            
            # Add patient_id for WHERE clause
            update_values.append(patient_id)
            
            # Build the final query
            update_query = f"UPDATE patients SET {', '.join(update_fields)} WHERE id = %s"
            
            print(f"🔧 Executing query: {update_query}")
            print(f"🔧 With values: {update_values}")
            
            cursor.execute(update_query, update_values)
            conn.commit()
            cursor.close()
            
            print("✅ Profile updated successfully")
            return True
            
        except Error as e:
            print(f"❌ Error updating patient profile: {e}")
            if conn:
                conn.rollback()
            return False

    def update_patient_eye_health(self, patient_id, eye_health_data):
        """Update patient eye health information"""
        try:
            conn = self.get_connection()
            if not conn:
                return False

            cursor = conn.cursor()
            
            print(f"🔧 Updating eye health for patient {patient_id}")
            print(f"🔧 Eye health data: {eye_health_data}")
            
            # Convert boolean strings to actual booleans
            wears_glasses = eye_health_data.get('wears_glasses')
            wears_contacts = eye_health_data.get('wears_contacts')
            
            if isinstance(wears_glasses, str):
                wears_glasses = wears_glasses.lower() == 'true'
            if isinstance(wears_contacts, str):
                wears_contacts = wears_contacts.lower() == 'true'
            
            # Check if record exists
            cursor.execute("SELECT id FROM patient_eye_health WHERE patient_id = %s", (patient_id,))
            exists = cursor.fetchone()
            
            if exists:
                # Update existing record
                update_query = """
                UPDATE patient_eye_health SET 
                    last_eye_exam = %s, vision_prescription_right = %s,
                    vision_prescription_left = %s, wears_glasses = %s,
                    wears_contacts = %s, family_history = %s,
                    updated_at = CURRENT_TIMESTAMP
                WHERE patient_id = %s
                """
                cursor.execute(update_query, (
                    eye_health_data.get('last_eye_exam'),
                    eye_health_data.get('vision_prescription_right'),
                    eye_health_data.get('vision_prescription_left'),
                    wears_glasses,
                    wears_contacts,
                    eye_health_data.get('family_history'),
                    patient_id
                ))
            else:
                # Insert new record
                insert_query = """
                INSERT INTO patient_eye_health 
                (patient_id, last_eye_exam, vision_prescription_right, vision_prescription_left,
                 wears_glasses, wears_contacts, family_history)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """
                cursor.execute(insert_query, (
                    patient_id,
                    eye_health_data.get('last_eye_exam'),
                    eye_health_data.get('vision_prescription_right'),
                    eye_health_data.get('vision_prescription_left'),
                    wears_glasses,
                    wears_contacts,
                    eye_health_data.get('family_history')
                ))
            
            conn.commit()
            cursor.close()
            print("✅ Eye health updated successfully")
            return True
            
        except Error as e:
            print(f"❌ Error updating eye health: {e}")
            if conn:
                conn.rollback()
            return False

    def update_medical_history(self, patient_id, medical_data):
        """Update patient medical history"""
        try:
            conn = self.get_connection()
            if not conn:
                return False

            cursor = conn.cursor()
            
            print(f"🔧 Updating medical history for patient {patient_id}")
            print(f"🔧 Medical data: {medical_data}")
            
            # First, clear existing medical history for this patient
            cursor.execute("DELETE FROM patient_medical_history WHERE patient_id = %s", (patient_id,))
            
            # Insert new conditions
            for condition in medical_data.get('conditions', []):
                if condition.get('name'):  # Only insert if name exists
                    cursor.execute("""
                        INSERT INTO patient_medical_history 
                        (patient_id, condition_name, condition_type, diagnosis_date, notes)
                        VALUES (%s, %s, 'chronic', %s, %s)
                    """, (patient_id, condition.get('name'), condition.get('diagnosis_date'), condition.get('notes', '')))
            
            # Insert new allergies
            for allergy in medical_data.get('allergies', []):
                if allergy.get('name'):  # Only insert if name exists
                    cursor.execute("""
                        INSERT INTO patient_medical_history 
                        (patient_id, condition_name, condition_type, diagnosis_date, notes)
                        VALUES (%s, %s, 'allergy', %s, %s)
                    """, (patient_id, allergy.get('name'), allergy.get('diagnosis_date'), allergy.get('notes', '')))
            
            # Insert new surgeries
            for surgery in medical_data.get('surgeries', []):
                if surgery.get('name'):  # Only insert if name exists
                    cursor.execute("""
                        INSERT INTO patient_medical_history 
                        (patient_id, condition_name, condition_type, diagnosis_date, notes)
                        VALUES (%s, %s, 'surgery', %s, %s)
                    """, (patient_id, surgery.get('name'), surgery.get('date'), surgery.get('notes', '')))
            
            conn.commit()
            cursor.close()
            print("✅ Medical history updated successfully")
            return True
            
        except Error as e:
            print(f"❌ Error updating medical history: {e}")
            if conn:
                conn.rollback()
            return False

    def update_medications(self, patient_id, medications):
        """Update patient medications"""
        try:
            conn = self.get_connection()
            if not conn:
                return False

            cursor = conn.cursor()
            
            print(f"🔧 Updating medications for patient {patient_id}")
            print(f"🔧 Medications: {medications}")
            
            # Clear existing medications
            cursor.execute("DELETE FROM patient_medications WHERE patient_id = %s", (patient_id,))
            
            # Insert new medications
            for med in medications:
                if med.get('name'):  # Only insert if name exists
                    cursor.execute("""
                        INSERT INTO patient_medications 
                        (patient_id, medication_name, dosage, frequency, start_date, end_date, prescribed_by)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """, (
                        patient_id, 
                        med.get('name'), 
                        med.get('dosage', ''), 
                        med.get('frequency', ''),
                        med.get('start_date'), 
                        med.get('end_date'), 
                        med.get('prescribed_by', '')
                    ))
            
            conn.commit()
            cursor.close()
            print("✅ Medications updated successfully")
            return True
            
        except Error as e:
            print(f"❌ Error updating medications: {e}")
            if conn:
                conn.rollback()
            return False

    def close(self):
        """Close database connection"""
        if self.connection and self.connection.is_connected():
            self.connection.close()
            print("✅ Database connection closed")

# Create global database instance
db = Database()