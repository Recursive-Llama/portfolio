import numpy as np
from collections import OrderedDict

class ComplexMemory:
    def __init__(self, max_size=1000):
        self.memory = OrderedDict()
        self.max_size = max_size

    def add(self, key, value):
        if len(self.memory) >= self.max_size:
            self.memory.popitem(last=False)  # Remove oldest item
        self.memory[key] = value

    def get(self, key):
        return self.memory.get(key)

    def search(self, query, top_k=5):
        # Simple cosine similarity search
        similarities = []
        for key, value in self.memory.items():
            similarity = np.dot(query, value) / (np.linalg.norm(query) * np.linalg.norm(value))
            similarities.append((key, similarity))
        return sorted(similarities, key=lambda x: x[1], reverse=True)[:top_k]

    def clear(self):
        self.memory.clear()

    def __len__(self):
        return len(self.memory)
