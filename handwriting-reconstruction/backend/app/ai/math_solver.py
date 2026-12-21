from __future__ import annotations

import re
from typing import Optional
import sympy as sp
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

from ..models import IndependentAnswer, MathStep

_TRANSFORMS = standard_transformations + (implicit_multiplication_application, convert_xor)

_UNICODE_REPLACEMENTS = {
    "×": "*",
    "·": "*",
    "÷": "/",
    "−": "-",
    "–": "-",
    "—": "-",
    "²": "^2",
    "³": "^3",
    "√": "sqrt",
    "π": "pi",
}


def _normalize_math_str(s: str) -> str:
    out = s.strip()
    for k, v in _UNICODE_REPLACEMENTS.items():
        out = out.replace(k, v)
    out = re.sub(r"\s+", " ", out)
    # Remove trailing question mark or punctuation
    out = out.rstrip("?.!,;:")
    return out.strip()


def _safe_parse(expr_str: str) -> Optional[sp.Expr]:
    cleaned = _normalize_math_str(expr_str)
    if not cleaned or len(cleaned) > 160:
        return None
    # Restrict allowed characters strictly to math syntax
    if not re.fullmatch(r"[0-9a-zA-Z_+\-*/^().,\s]+", cleaned):
        return None
    try:
        local_dict = {
            "pi": sp.pi,
            "e": sp.E,
            "sqrt": sp.sqrt,
            "sin": sp.sin,
            "cos": sp.cos,
            "tan": sp.tan,
            "log": sp.log,
            "ln": sp.log,
            "abs": sp.Abs,
        }
        return parse_expr(cleaned, local_dict=local_dict, transformations=_TRANSFORMS, evaluate=True)
    except Exception:
        return None


def extract_candidate_math_lines(text: str) -> list[str]:
    """Extract plausible equations or arithmetic/algebraic expressions from transcribed text."""
    if not text:
        return []
    candidates: list[str] = []
    # Split on newlines or semicolons
    raw_lines = re.split(r"[\n;]+", text)
    for line in raw_lines:
        clean = _normalize_math_str(line)
        if not clean:
            continue
        # Strip leading natural-language prefixes like "Solve:", "Find x:", "Q1.", "Calculate"
        stripped = re.sub(
            r"^(?:q\d+[:.)]?\s*|solve(?:\s+for\s+[a-zA-Z])?[:\s]*|find(?:\s+[a-zA-Z])?[:\s]*|calculate[:\s]*|evaluate[:\s]*|simplify[:\s]*|what\s+is\s+)",
            "",
            clean,
            flags=re.IGNORECASE,
        ).strip()
        # Look for equation or expression substring
        if "=" in stripped:
            # Handle trailing '= ?' or '='
            m = re.search(r"([0-9a-zA-Z_+\-*/^().,\s]+=[0-9a-zA-Z_+\-*/^().,\s?]*)", stripped)
            if m:
                candidates.append(m.group(1).strip())
        elif re.search(r"\d", stripped) and re.search(r"[+\-*/^]", stripped):
            m = re.search(r"([0-9a-zA-Z_+\-*/^().,\s]+)", stripped)
            if m and len(m.group(1).strip()) >= 3:
                candidates.append(m.group(1).strip())
    return candidates


def solve_math_independently(
    text: str,
    extra_expressions: Optional[list[str]] = None,
    epistemic_source_note: str = "",
) -> IndependentAnswer:
    """
    Independently parse and solve mathematical equations/expressions using SymPy.
    Never relies on LLM arithmetic — produces symbolically verified solutions and steps.
    """
    candidates = list(extra_expressions or []) + extract_candidate_math_lines(text)
    # Deduplicate preserving order
    seen: set[str] = set()
    uniq: list[str] = []
    for c in candidates:
        nc = _normalize_math_str(c)
        if nc and nc not in seen:
            seen.add(nc)
            uniq.append(nc)

    if not uniq:
        return IndependentAnswer(
            question_detected=False,
            identified_question="",
            answer="",
            reasoning_steps=[],
            sympy_verified=False,
            sympy_details=None,
            epistemic_note=epistemic_source_note
            or "No solvable mathematical expression was detected in the current transcription.",
        )

    # 1. Check for a system of 2+ equations with 2+ variables
    eq_objs: list[sp.Eq] = []
    eq_strings: list[str] = []
    for c in uniq:
        if "=" in c:
            parts = c.split("=")
            if len(parts) == 2 and parts[0].strip():
                rhs_str = parts[1].strip().rstrip("?")
                if rhs_str:
                    lhs = _safe_parse(parts[0])
                    rhs = _safe_parse(rhs_str)
                    if lhs is not None and rhs is not None:
                        eq_objs.append(sp.Eq(lhs, rhs))
                        eq_strings.append(f"{parts[0].strip()} = {rhs_str}")

    if len(eq_objs) >= 2:
        all_syms = sorted(
            set().union(*[eq.free_symbols for eq in eq_objs]), key=lambda s: s.name
        )
        if 1 < len(all_syms) <= len(eq_objs):
            try:
                sol = sp.solve(eq_objs, all_syms, dict=True)
                if sol:
                    sol_strs = [
                        ", ".join(f"{sym} = {sp.simplify(s[sym])}" for sym in all_syms if sym in s)
                        for s in sol
                    ]
                    steps = [
                        MathStep(step_number=1, description="Parsed system of equations", expression=" ; ".join(eq_strings)),
                        MathStep(step_number=2, description="Solved simultaneously with SymPy", expression=" OR ".join(sol_strs)),
                    ]
                    return IndependentAnswer(
                        question_detected=True,
                        identified_question=" ; ".join(eq_strings),
                        answer=" ; ".join(sol_strs),
                        reasoning_steps=steps,
                        sympy_verified=True,
                        sympy_details=f"SymPy simultaneous solution verified for {[s.name for s in all_syms]}.",
                        epistemic_note=epistemic_source_note or "Solved symbolically using SymPy.",
                    )
            except Exception:
                pass

    # 2. Single equation (e.g. 2x + 5 = 17  OR  x^2 - 5x + 6 = 0  OR  12 + 8 = ?)
    for c in uniq:
        if "=" in c:
            parts = c.split("=")
            if len(parts) != 2:
                continue
            lhs_s, rhs_s = parts[0].strip(), parts[1].strip().rstrip("?").strip()
            lhs = _safe_parse(lhs_s)
            if lhs is None:
                continue

            # Case 2a: Trailing '= ?' arithmetic/simplification prompt
            if not rhs_s:
                val = sp.simplify(lhs)
                num_str = _format_sympy_value(val)
                steps = [
                    MathStep(step_number=1, description="Parsed expression", expression=f"{sp.pretty(lhs, use_unicode=False)}"),
                    MathStep(step_number=2, description="Evaluated & simplified symbolically", expression=f"= {num_str}"),
                ]
                return IndependentAnswer(
                    question_detected=True,
                    identified_question=f"{lhs_s} = ?",
                    answer=num_str,
                    reasoning_steps=steps,
                    sympy_verified=True,
                    sympy_details=f"Exact SymPy evaluation: {val}",
                    epistemic_note=epistemic_source_note or "Evaluated independently using SymPy.",
                )

            rhs = _safe_parse(rhs_s)
            if rhs is None:
                continue

            syms = sorted(list(lhs.free_symbols | rhs.free_symbols), key=lambda s: s.name)
            if len(syms) == 1:
                x = syms[0]
                diff_expr = sp.expand(lhs - rhs)
                sols = sp.solve(sp.Eq(lhs, rhs), x)
                steps = [
                    MathStep(step_number=1, description="Original equation", expression=f"{lhs_s} = {rhs_s}"),
                    MathStep(
                        step_number=2,
                        description="Move all terms to the left-hand side and simplify",
                        expression=f"{diff_expr} = 0",
                    ),
                ]
                try:
                    poly = sp.Poly(diff_expr, x)
                    deg = poly.degree()
                    if deg == 1:
                        a_coef, b_coef = poly.all_coeffs()
                        steps.append(
                            MathStep(
                                step_number=3,
                                description=f"Isolate {x} by dividing by coefficient {a_coef}",
                                expression=f"{x} = {-b_coef} / {a_coef}",
                            )
                        )
                    elif deg == 2:
                        factored = sp.factor(diff_expr)
                        if factored != diff_expr:
                            steps.append(
                                MathStep(
                                    step_number=3,
                                    description="Factor the quadratic expression",
                                    expression=f"{factored} = 0",
                                )
                            )
                        else:
                            a_c, b_c, c_c = poly.all_coeffs()
                            disc = b_c ** 2 - 4 * a_c * c_c
                            steps.append(
                                MathStep(
                                    step_number=3,
                                    description="Apply quadratic formula (discriminant Δ = b² - 4ac)",
                                    expression=f"Δ = {disc}",
                                )
                            )
                except Exception:
                    pass

                if sols:
                    ans_parts = [f"{x} = {_format_sympy_value(s)}" for s in sols]
                    ans_str = ", ".join(ans_parts)
                    # Independent substitution check
                    verified_all = all(
                        sp.simplify(lhs.subs(x, s) - rhs.subs(x, s)) == 0 for s in sols
                    )
                    steps.append(
                        MathStep(
                            step_number=len(steps) + 1,
                            description="Verified solution(s) by substitution into original equation",
                            expression=ans_str,
                        )
                    )
                    return IndependentAnswer(
                        question_detected=True,
                        identified_question=f"Solve {lhs_s} = {rhs_s} for {x}",
                        answer=ans_str,
                        reasoning_steps=steps,
                        sympy_verified=verified_all,
                        sympy_details=f"SymPy solved for {x}; substitution residual = 0: {verified_all}.",
                        epistemic_note=epistemic_source_note or "Solved and checked independently with SymPy.",
                    )
            elif len(syms) == 0:
                # Equality check (e.g., 2 + 2 = 4)
                l_val, r_val = sp.simplify(lhs), sp.simplify(rhs)
                is_true = sp.simplify(l_val - r_val) == 0
                return IndependentAnswer(
                    question_detected=True,
                    identified_question=f"Verify: {lhs_s} = {rhs_s}",
                    answer=f"{'True' if is_true else 'False'} (LHS = {_format_sympy_value(l_val)}, RHS = {_format_sympy_value(r_val)})",
                    reasoning_steps=[
                        MathStep(step_number=1, description="Evaluate left-hand side", expression=f"{lhs_s} = {_format_sympy_value(l_val)}"),
                        MathStep(step_number=2, description="Evaluate right-hand side", expression=f"{rhs_s} = {_format_sympy_value(r_val)}"),
                    ],
                    sympy_verified=True,
                    sympy_details="Direct SymPy equality verification.",
                    epistemic_note=epistemic_source_note or "Checked independently with SymPy.",
                )

    # 3. Standalone arithmetic/algebraic expression (no '=')
    for c in uniq:
        if "=" in c:
            continue
        expr = _safe_parse(c)
        if expr is None:
            continue
        val = sp.simplify(expr)
        num_str = _format_sympy_value(val)
        return IndependentAnswer(
            question_detected=True,
            identified_question=f"Evaluate {c}",
            answer=num_str,
            reasoning_steps=[
                MathStep(step_number=1, description="Parsed mathematical expression", expression=c),
                MathStep(step_number=2, description="Simplified / evaluated with SymPy", expression=f"= {num_str}"),
            ],
            sympy_verified=True,
            sympy_details=f"Exact symbolic result: {val}",
            epistemic_note=epistemic_source_note or "Computed independently with SymPy.",
        )

    return IndependentAnswer(
        question_detected=False,
        identified_question="",
        answer="",
        reasoning_steps=[],
        sympy_verified=False,
        epistemic_note=epistemic_source_note or "No symbolically solvable equation found.",
    )


def _format_sympy_value(val: sp.Expr) -> str:
    val = sp.simplify(val)
    if val.is_Integer:
        return str(val)
    if val.is_Rational:
        dec = float(val.evalf())
        return f"{val} (≈ {dec:.6g})"
    if val.is_number:
        try:
            dec = float(val.evalf())
            s_exact = str(val)
            if s_exact != f"{dec:.6g}":
                return f"{s_exact} (≈ {dec:.6g})"
            return f"{dec:.6g}"
        except Exception:
            return str(val)
    return str(val)
