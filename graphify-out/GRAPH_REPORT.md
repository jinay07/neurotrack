# Graph Report - neurotrack  (2026-09-06)

## Corpus Check
- 51 files · ~52,297 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 206 nodes · 270 edges · 16 communities detected
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `505ee9ee`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]

## God Nodes (most connected - your core abstractions)
1. `saveProfile()` - 9 edges
2. `useAuth()` - 7 edges
3. `getDashboardData()` - 7 edges
4. `analyzeDyslexia()` - 7 edges
5. `explainResult()` - 6 edges
6. `signUp()` - 6 edges
7. `signInWithGoogle()` - 6 edges
8. `analyzeASD()` - 6 edges
9. `analyzeDysgraphia()` - 6 edges
10. `Card()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `handleGoogleLogin()` --calls--> `signInWithGoogle()`  [INFERRED]
  app/(auth)/login.tsx → services/firebase/auth.ts
- `handleSignup()` --calls--> `signUp()`  [INFERRED]
  app/(auth)/signup.tsx → services/firebase/auth.ts
- `handleGoogleSignup()` --calls--> `signInWithGoogle()`  [INFERRED]
  app/(auth)/signup.tsx → services/firebase/auth.ts
- `handleSubmit()` --calls--> `analyzeDyslexia()`  [INFERRED]
  app/tests/dyslexia.tsx → services/scoring/dyslexia.ts
- `handleSubmit()` --calls--> `analyzeADHD()`  [INFERRED]
  app/tests/adhd.tsx → services/scoring/adhd.ts

## Communities (46 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.13
Nodes (11): handleEmailContinue(), handleForgotPassword(), handleGoogleLogin(), handleGoogleSignup(), handleSignup(), checkUserExists(), createBlankProfile(), resetPassword() (+3 more)

### Community 1 - "Community 1"
Cohesion: 0.19
Nodes (14): getDashboardData(), getExerciseLogs(), getProfile(), getRecentTests(), getTestHistory(), getTestsByDisorder(), saveExerciseCompletion(), calculateOverallProgress() (+6 more)

### Community 2 - "Community 2"
Cohesion: 0.19
Nodes (8): analyzeDyslexia(), compareSpelling(), compareTexts(), getRiskLevel(), transcribeAudio(), handleSubmit(), stopRecording(), Card()

### Community 3 - "Community 3"
Cohesion: 0.19
Nodes (8): createAdhdAssessment(), analyzeADHD(), getRiskLevel(), handleInformantSelection(), handleReactionTap(), handleSubmit(), seqLengthForLevel(), startMemoryRound()

### Community 4 - "Community 4"
Cohesion: 0.25
Nodes (8): saveTestResult(), fetchExplanation(), getInsightsList(), getMetricCards(), handleSaveAndContinue(), callGemini(), explainResult(), RiskMeter()

### Community 5 - "Community 5"
Cohesion: 0.21
Nodes (5): ProfileScreen(), signOut(), calculateStreakAndPoints(), buildDaysList(), getDaysInCurrentMonth()

### Community 6 - "Community 6"
Cohesion: 0.36
Nodes (9): calculateDailyOverallProgress(), calculateProgress(), getDailyCategoryProgress(), getDayProgress(), getMetricSummary(), getProgressColor(), getRiskColors(), getSelectedDateLogs() (+1 more)

### Community 7 - "Community 7"
Cohesion: 0.31
Nodes (7): handleFinish(), handleNext(), handleSelect(), saveProgress(), checkAndUpdateMainAssessmentStatus(), completeQuestionnaire(), updateQuestionnaireProgress()

### Community 8 - "Community 8"
Cohesion: 0.4
Nodes (6): handleFinish(), handleNext(), toggle(), validateStep(), handleSave(), saveProfile()

### Community 9 - "Community 9"
Cohesion: 0.36
Nodes (6): analyzeASD(), getRiskLevel(), handleBack(), handleNext(), handleSelectOption(), handleSubmit()

### Community 10 - "Community 10"
Cohesion: 0.29
Nodes (4): RootLayout(), getUserProfile(), setupAuthListener(), useAuth()

### Community 11 - "Community 11"
Cohesion: 0.39
Nodes (5): analyzeDysgraphia(), getRiskLevel(), handleSubmit(), pickImage(), takePhoto()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `saveProfile()` connect `Community 8` to `Community 1`, `Community 5`?**
  _High betweenness centrality (0.150) - this node is a cross-community bridge._
- **Why does `signOut()` connect `Community 5` to `Community 0`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Why does `saveTestResult()` connect `Community 4` to `Community 1`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `saveProfile()` (e.g. with `handleFinish()` and `handleSave()`) actually correct?**
  _`saveProfile()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._