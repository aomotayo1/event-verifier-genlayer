# { "Depends": "py-genlayer:test" }
from genlayer import *

class HelloWorld(gl.Contract):
    """
    Hello World - Minimal test contract
    """
    
    message: str
    
    def __init__(self):
        self.message = "Hello World!"
    
    @gl.public.view
    def greet(self) -> str:
        return self.message
    
    @gl.public.write
    def set_message(self, new_message: str) -> str:
        self.message = new_message
        return new_message
