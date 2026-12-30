namespace Progress

def advance (stage : Nat) : Nat :=
  if stage < 4 then stage + 1 else stage

theorem staysCapped (stage : Nat) (valid : stage ≤ 4) : advance stage ≤ 4 := by
  unfold advance
  split
  · exact Nat.succ_le_of_lt (by assumption)
  · exact valid

end Progress
