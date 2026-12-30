# Preface: 48. Odd Lights

> **Topic:** `bit-manipulation` · **Difficulty:** Easy · **Core Pattern:** Parity mask

---

## 1. Prerequisites & Core Concepts

Accumulate masks with XOR.

## 2. Problem Reframing

What is the net effect of two identical toggles?

## 3. Problem Signals & Pattern Recognition

The order of independent flips has no effect on the final state.

## 4. The Trap: Why the Obvious Approach Fails

OR loses cancellations. Repeating a mask twice cancels every effect.

## 5. Core Intuition & Invariant

Accumulate masks with XOR. Each bit of the accumulator tracks the parity of all toggles so far. Count the final one bits.

## 6. Visual Dry Run

Mask 3 turns on two lights. Mask 1 turns the lower one off.

## 7. Implementation Blueprint

Initialize a zero mask. XOR each reading into it and count the remaining set bits.

## 8. Edge Cases & Common Pitfalls

For `[7, 7]` the answer is `0`.

## 9. Related Problems in This Repo

- Switch Cost (`run pb 47`)
- Solo Badges (`run pb 8`)

## 10. Recall Check (For Future Review)

When does parity change?
