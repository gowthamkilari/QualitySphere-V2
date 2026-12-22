# Manual regression checklist

Run these against a fresh local workspace. Record actual result, environment and evidence for each execution.

| ID | Technique / type | Steps | Expected |
|---|---|---|---|
| QS-01 | Smoke | Sign in with tester; create valid defect | Open defect appears |
| QS-02 | Negative | Enter wrong password | Access denied |
| QS-03 | Boundary value | API title lengths 4/5/6/119/120/121 | Only 5–120 accepted |
| QS-04 | Equivalence partition | Submit each valid severity and an invalid severity via API | Four valid values accepted; others rejected |
| QS-05 | State transition | Open → in progress → resolved → reviewer closed | Audit event for each transition |
| QS-06 | Negative authorization | Tester attempts close via API | 403 |
| QS-07 | Concurrency | Submit two changes with same version | One succeeds; other returns 409 |
| QS-08 | Security | Create title containing HTML markup and inspect rendered DOM | Text only; no injected element |
| QS-09 | Functional | Filter by open, then clear filter | Matching defects, then all |
| QS-10 | AI triage | Submit "permission denied invalid bearer credentials unauthorized" | Authorization category and suggested checks |
| QS-11 | Regression | Restart defect service with same database | Existing defects and history remain |
| QS-12 | Sanity | Generate title boundary scenarios | Six distinct cases with expected outcome |

Defect report template: summary, severity, affected build/browser, preconditions,
steps to reproduce, expected result, actual result, evidence, status.
Lifecycle: open → in progress → resolved → closed, with reopen from resolved/closed.
Testing workflow: requirements review, test planning, design, environment setup,
execution, defect reporting/retest, closure and regression.
