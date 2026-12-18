import os
import sqlite3
import hashlib
from typing import Dict, Any, List
import json

class Memory:
    def __init__(self, base_dir):
        self.db_path = os.path.join(base_dir, 'morpheus.db')
        self.setup_database()

    def setup_database(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Create tables if they don't exist
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY,
            name TEXT,
            status TEXT
        )''')
        
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS issues (
            id INTEGER PRIMARY KEY,
            project_name TEXT,
            description TEXT
        )''')
        
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS interaction_history (
            id INTEGER PRIMARY KEY,
            prompt_hash TEXT,
            response TEXT,
            effectiveness FLOAT DEFAULT 0.5,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )''')
        
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS error_patterns (
            id INTEGER PRIMARY KEY,
            error_type TEXT UNIQUE,
            frequency INTEGER DEFAULT 1,
            last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
        )''')
        
        # Ensure ai_type column exists in interaction_history
        self.ensure_column_exists(cursor, 'interaction_history', 'ai_type', 'TEXT')
        
        conn.commit()
        conn.close()

    def ensure_column_exists(self, cursor, table_name, column_name, column_type):
        cursor.execute(f"PRAGMA table_info({table_name})")
        columns = [column[1] for column in cursor.fetchall()]
        if column_name not in columns:
            cursor.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_type}")

    def log_interaction(self, prompt: str, response: str, ai_type: str):
        prompt_hash = hashlib.md5(prompt.encode()).hexdigest()
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
        INSERT INTO interaction_history (prompt_hash, response, ai_type)
        VALUES (?, ?, ?)
        ''', (prompt_hash, json.dumps(response), ai_type))
        conn.commit()
        conn.close()

    def update_effectiveness(self, prompt_hash: str, effectiveness: float):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
        UPDATE interaction_history
        SET effectiveness = ?
        WHERE prompt_hash = ?
        ''', (effectiveness, prompt_hash))
        conn.commit()
        conn.close()

    def log_error(self, error_type: str):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
        INSERT INTO error_patterns (error_type)
        VALUES (?)
        ON CONFLICT(error_type) DO UPDATE SET 
        frequency = frequency + 1,
        last_seen = CURRENT_TIMESTAMP
        ''', (error_type,))
        conn.commit()
        conn.close()

    def get_common_errors(self) -> List[str]:
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
        SELECT error_type FROM error_patterns
        ORDER BY frequency DESC
        LIMIT 5
        ''')
        errors = [row[0] for row in cursor.fetchall()]
        conn.close()
        return errors

    def get_successful_responses(self, ai_type: str) -> List[Dict[str, Any]]:
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
        SELECT prompt_hash, response FROM interaction_history
        WHERE ai_type = ? AND effectiveness > 0.8
        ORDER BY effectiveness DESC
        LIMIT 10
        ''', (ai_type,))
        responses = [{"prompt_hash": row[0], "response": json.loads(row[1])} for row in cursor.fetchall()]
        conn.close()
        return responses

    def print_database_contents(self):
        self._print_table_contents(self.db_path, 'projects')
        self._print_table_contents(self.db_path, 'issues')
        self._print_table_contents(self.db_path, 'interaction_history')
        self._print_table_contents(self.db_path, 'error_patterns')

    def _print_table_contents(self, db_path, table_name):
        try:
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            cursor.execute(f"SELECT * FROM {table_name}")
            rows = cursor.fetchall()
            print(f"\nContents of {table_name} in {os.path.basename(db_path)}:")
            for row in rows:
                print(row)
            conn.close()
        except sqlite3.Error as e:
            print(f"Error reading {table_name} from {os.path.basename(db_path)}: {e}")

    def analyze_and_learn(self):
        common_errors = self.get_common_errors()
        successful_responses = {
            "anthropic": self.get_successful_responses("anthropic"),
            "openai": self.get_successful_responses("openai")
        }
        
        return {
            "common_errors": common_errors,
            "successful_patterns": successful_responses
        }

# Usage
if __name__ == "__main__":
    memory = Memory(os.path.dirname(os.path.abspath(__file__)))
    memory.print_database_contents()

