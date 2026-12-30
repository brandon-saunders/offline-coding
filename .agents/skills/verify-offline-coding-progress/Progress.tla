---- MODULE Progress ----
EXTENDS Naturals
VARIABLES stage, count
vars == <<stage, count>>

Init == stage = 0 /\ count = 0
Complete ==
  /\ count < 5
  /\ count' = count + 1
  /\ stage' = IF stage < 4 THEN stage + 1 ELSE stage
Undo ==
  /\ count > 0
  /\ count' = count - 1
  /\ stage' = IF count' < 4 THEN count' ELSE 4
Next == Complete \/ Undo

CorrectStage == stage = IF count < 4 THEN count ELSE 4
====
