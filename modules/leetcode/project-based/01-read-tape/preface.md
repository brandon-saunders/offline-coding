# Preface: 1. Read Tape

> **Topic:** `arrays-and-hashing` · **Difficulty:** Medium · **Core Pattern:** Length-prefixed records

---

## 1. Prerequisites & Core Concepts

In a half-open slice `s[a:b]`, the length is `b - a`. The next unread character is at index `b`.

## 2. Problem Reframing

Can the header tell you exactly when a character stops being part of the current message?

## 3. Problem Signals & Pattern Recognition

A separator can appear inside the text. The length supplies a boundary even when the message itself resembles a header.

## 4. The Trap: Why the Obvious Approach Fails

Splitting at every marker breaks a message like `a#b`. Repeatedly slicing off the consumed prefix works but copies the remaining tape each time, potentially taking quadratic time.

## 5. Core Intuition & Invariant

At the start of every record, the cursor points to the first unread length digit. Consuming the header and exactly its declared number of characters restores that property.

## 6. Visual Dry Run

`3#a#b0#` → read `3#` → slice `[2:5]` gives `a#b` → read `0#` → slice `[7:7]` gives the empty string.

## 7. Implementation Blueprint

Accumulate digits one at a time until the marker. Advance past it, append the declared slice, and jump to its end. Stop when the cursor reaches the tape length.

## 8. Edge Cases & Common Pitfalls

Even an empty record consumes its header. Reading digits incrementally also handles a header with thousands of leading zeros.

## 9. Related Problems in This Repo

- Echo Fold (`run pb 16`)
- Relay Depth (`run pb 18`)

## 10. Recall Check (For Future Review)

Why can a message begin with a digit? Which cursor movement guarantees progress on an empty message?
