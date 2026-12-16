import utils

class base:
    def get_json(self):
        return utils.encode(self.__dict__)

class join(base):
    def __init__(self, name: str, room: str,types: str):
        self.name = name
        self.room = room
        self.types = types

class chat(base):
    def __init__(self, types: str,content: str):
        self.content = content
        self.types = types

class audio_chat(base):
    def __init__(self, types: str,room: str,name: str,content: str,conline_count:int,timestamp:int):
        self.types = types
        self.room = room
        self.name = name
        self.content = content
        self.timestamp = timestamp

class audio_system(base):
    def __init__(self, types: str,room: str,content: str,conline_count:int,timestamp:int):
        self.types = types
        self.room = room
        self.content = content
        self.conline_count = conline_count
        self.timestamp = timestamp

class errors(base):
    def __init__(self, types: str,code: str,message: str):
        self.types = types
        self.code = code
        self.message = message
