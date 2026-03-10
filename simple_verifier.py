# { "Depends": "py-genlayer:test" }
from genlayer import *
import typing

class SimpleVerifier(gl.Contract):
    """
    Simple Event Verifier - Basic version without LLM
    """
    
    def __init__(self):
        self.stored_verdict = "NOT_SET"
        self.claim_history = {}
    
    @gl.public.write
    def set_verdict(self, verdict: str) -> str:
        """
        Manually set a verdict (for testing)
        """
        self.stored_verdict = verdict
        return verdict
    
    @gl.public.write
    def store_claim(self, claim: str, verdict: str) -> bool:
        """
        Store a claim with its verdict
        """
        self.claim_history[claim] = verdict
        return True
    
    @gl.public.view
    def get_last_verdict(self) -> str:
        """Get the last stored verdict"""
        return self.stored_verdict
    
    @gl.public.view
    def get_claim_verdict(self, claim: str) -> str:
        """Get verdict for a specific claim"""
        return self.claim_history.get(claim, "NOT_FOUND")
    
    @gl.public.view
    def get_all_claims(self) -> list:
        """Get all stored claims"""
        return list(self.claim_history.keys())
