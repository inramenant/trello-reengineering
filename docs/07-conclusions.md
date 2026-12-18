# 7. Conclusions, limitations and recommendations

## 7.1 Conclusions

1. **The problem was real and measurable.** The legacy app lost all data on reload, had 6
   functional defects, 98 known vulnerabilities (40 critical or high), no working tests, a
   deprecated toolchain and data-shape knowledge copied into three components.
2. **Incremental reengineering was the right strategy.** Alternative A1 scored 4.30 against
   3.40 for the next best option and stayed first under every weighting tested. Five increments
   were each released and could each be rolled back. No step needed a "big bang".
3. **The safety net made the change safe.** 21 characterization tests written *before* any
   change pinned the legacy behaviour. They stayed green through restructuring and
   replatforming, and changed only where a defect was fixed on purpose.
4. **The objectives were met with evidence.** All 12 success criteria are met:
   vulnerabilities 98 → 0, coverage 0% → 99.3%, duplication 3.32% → 0%, defects 6 → 0, build
   6.3 s → 0.73 s, data now survives reloads, and a rollback was rehearsed in 6 s with no data
   loss. CI (SC11) is green on GitHub Actions.
5. **Governance was useful, not ceremonial.** The hybrid life cycle absorbed two defects that
   were found only during implementation. The change-control process handled a rehearsal
   finding (CR-06) without disturbing the release.

## 7.2 Limitations

- **Hosted CI started late.** The repository was published after v0.5.0, so earlier merges were
  checked only locally. The release workflow's last step, uploading the container image to the
  registry, failed and is still open. The image has not been scanned for vulnerabilities.
- **Drag-and-drop** is verified manually in a real browser; there is no automated end-to-end test.
- **Measurements** come from one machine and single runs. Timings are indicative.
- **Scale.** The system is small (≈ 560 SLOC after reengineering). The methods transfer to larger
  systems, but the absolute numbers do not.
- **Persistence is per browser and per device.** There is no sync or export. Clearing site data
  deletes the boards. This is a conscious trade-off (ADR-0005).
- **Read-only mode is silent** (finding F1): when the app cannot save, it does not tell the user.
- **Effort data.** The implementation was AI-assisted, so the actual hours cannot validate the
  manual PERT estimate (section 3.4).

## 7.3 Recommendations

| Priority | Recommendation | Backlog |
|---|---|---|
| 1 | Fix the container image upload in the release workflow; scan the image | follow-up to PB-18, PB-19 |
| 2 | Show a banner when storage is read-only, unavailable or recovered | PB-27 (CR-06) |
| 3 | Add Playwright end-to-end tests for drag-and-drop and the reload flow | PB-21 |
| 4 | Add export and import of boards as JSON, as a user-controlled backup | roadmap phase 9 |
| 5 | Migrate to TypeScript, starting with `domain/` and `infrastructure/` | roadmap phase 7 |
| 6 | Upgrade to React 19 and ESLint 10 once the plugins support them, behind the same pipeline | roadmap phase 8 |

## 7.4 Lessons learned

- **Write the tests that describe today's behaviour first, even the wrong behaviour.** Tests that
  pin known bugs make the later fix an explicit, reviewable decision.
- **Quality gates catch design problems early.** The complexity rule rejected a reducer `switch`
  with complexity 21 before it was merged.
- **Rehearse the rollback, do not just write it down.** The rehearsal confirmed that data
  survives, and it found a user-experience gap (F1) that no test had covered.
- **Make the pipeline fail on purpose once.** A gate that has never failed is not yet evidence.
- **Estimates for manual work do not transfer to AI-assisted delivery.** The bottleneck moves to
  specifying, reviewing and verifying, and plans should size that work explicitly.

## 7.5 References

1. Feathers, M. *Working Effectively with Legacy Code*. Prentice Hall, 2004 (characterization tests, seams).
2. Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018.
3. Chikofsky, E. J., Cross, J. H. "Reverse Engineering and Design Recovery: A Taxonomy." *IEEE Software* 7(1), 1990.
4. Lehman, M. M. "Programs, Life Cycles, and Laws of Software Evolution." *Proceedings of the IEEE* 68(9), 1980.
5. Cunningham, W. "The WyCash Portfolio Management System." OOPSLA '92 Experience Report, 1992 (technical debt).
6. Kruchten, P., Nord, R., Ozkaya, I. *Managing Technical Debt*. Addison-Wesley, 2019.
7. Humble, J., Farley, D. *Continuous Delivery*. Addison-Wesley, 2010.
8. Forsgren, N., Humble, J., Kim, G. *Accelerate*. IT Revolution, 2018.
9. Nygard, M. "Documenting Architecture Decisions." 2011 (ADR format).
10. Project Management Institute. *A Guide to the Project Management Body of Knowledge (PMBOK Guide)*, 7th ed., 2021 (PERT, RACI, risk register).
11. McCabe, T. J. "A Complexity Measure." *IEEE Transactions on Software Engineering* SE-2(4), 1976.
12. OWASP. *Secure Headers Project* and *Content Security Policy Cheat Sheet*.
13. W3C. *Web Content Accessibility Guidelines (WCAG) 2.2*, 2023.
14. Conventional Commits 1.0.0 specification; Semantic Versioning 2.0.0.
15. Tool documentation: React, Vite, Vitest, ESLint, jscpd, @hello-pangea/dnd, GitHub Actions, nginx.
