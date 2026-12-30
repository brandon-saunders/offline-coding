# Preface: 16. Echo Fold

> **Topic:** `stack` · **Difficulty:** Easy · **Core Pattern:** Cancellation stack

---

## 1. Prerequisites & Core Concepts

Keep the reduced prefix on a stack.

## 2. Problem Reframing

Where can the next cancellation occur in a reduced prefix?

## 3. Problem Signals & Pattern Recognition

Deletions expose earlier letters in reverse insertion order.

## 4. The Trap: Why the Obvious Approach Fails

A single pass that skips matched pairs misses new neighbors exposed by deletion.

## 5. Core Intuition & Invariant

Keep the reduced prefix on a stack. The only new pair possible touches its top and the incoming letter.

## 6. Visual Dry Run

Removing bb leaves aa, which disappears too.

## 7. Implementation Blueprint

Append letters to a list. Pop instead when the incoming letter equals the top. Join the survivors once.

## 8. Edge Cases & Common Pitfalls

For `'abbc'` the answer is `'ac'`.

## 9. Related Problems in This Repo

- Next Surge (`run pb 17`)
- Relay Depth (`run pb 18`)

## 10. Recall Check (For Future Review)

Why can one deletion expose another pair?
