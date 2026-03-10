# { "Depends": "py-genlayer:test" }
from genlayer import *
import typing

class EventVerifier(gl.Contract):
    """
    Event Verifier - Verifies claims using AI
    """
    
    @gl.public.write
    def verify_claim(self, claim: str) -> str:
        """
        Verify a claim using LLM analysis
        """
        def analyze_claim() -> str:
            prompt = f"""You are a fact-checker. Analyze this claim and respond with ONLY one word:
            
Claim: {claim}

Is this claim TRUE, FALSE, or UNCERTAIN?
Respond with exactly: TRUE or FALSE or UNCERTAIN"""
            return gl.nondet.exec_prompt(prompt)
        
        try:
            result = gl.eq_principle.prompt_non_comparative(
                analyze_claim,
                task="Determine if the claim is TRUE, FALSE, or UNCERTAIN",
                criteria="Correctly identify factual claims as TRUE or FALSE"
            )
            result = result.upper().strip()
            
            if "TRUE" in result and "FALSE" not in result:
                return "TRUE"
            elif "FALSE" in result:
                return "FALSE"
            else:
                return "UNCERTAIN"
            
        except Exception as e:
            return f"ERROR: {str(e)}"
    
    @gl.public.view
    def check_claim(self, claim: str) -> str:
        """Check a claim - re-verifies using LLM"""
        return self.verify_claim(claim)
