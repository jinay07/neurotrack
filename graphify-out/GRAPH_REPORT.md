# Graph Report - neurotrack  (2026-10-12)

## Corpus Check
- 75 files · ~613,114 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 391 nodes · 564 edges · 22 communities detected
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 56 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `48bcbc4c`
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
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]

## God Nodes (most connected - your core abstractions)
1. `saveDyslexiaTaskResult()` - 13 edges
2. `Card()` - 11 edges
3. `saveProfile()` - 11 edges
4. `recordResponse()` - 7 edges
5. `recordResponse()` - 7 edges
6. `useAuth()` - 7 edges
7. `getDashboardData()` - 7 edges
8. `analyzeDysgraphia()` - 7 edges
9. `analyzeDyslexia()` - 7 edges
10. `handleAnalyze()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `handleSaveName()` --calls--> `saveProfile()`  [INFERRED]
  app/profile.tsx → services/firebase/firestore.ts
- `handleAddChild()` --calls--> `saveProfile()`  [INFERRED]
  app/profile.tsx → services/firebase/firestore.ts
- `handleGoogleLogin()` --calls--> `signInWithGoogle()`  [INFERRED]
  app/(auth)/login.tsx → services/firebase/auth.ts
- `handleSignup()` --calls--> `signUp()`  [INFERRED]
  app/(auth)/signup.tsx → services/firebase/auth.ts
- `handleGoogleSignup()` --calls--> `signInWithGoogle()`  [INFERRED]
  app/(auth)/signup.tsx → services/firebase/auth.ts

## Communities (61 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (15): handleFinishReading(), handleQuestionResponse(), processFinishReading(), saveAndComplete(), getORFFormForChild(), loadData(), finishTest(), handleTestResponse() (+7 more)

### Community 1 - "Community 1"
Cohesion: 0.09
Nodes (15): RootLayout(), handleEmailContinue(), handleForgotPassword(), handleGoogleLogin(), handleGoogleSignup(), handleSignup(), checkUserExists(), createBlankProfile() (+7 more)

### Community 2 - "Community 2"
Cohesion: 0.12
Nodes (13): handleAddChild(), handleSaveName(), ProfileScreen(), handleFinish(), handleNext(), toggle(), validateStep(), handleSave() (+5 more)

### Community 3 - "Community 3"
Cohesion: 0.13
Nodes (15): saveTestResult(), fetchExplanation(), getInsightsList(), getMetricCards(), handleSaveAndContinue(), analyzeDyslexia(), compareSpelling(), compareTexts() (+7 more)

### Community 4 - "Community 4"
Cohesion: 0.15
Nodes (16): clearPlaybackTimers(), endRound(), handleBeginTask(), handleCompleteTask(), handlePadTap(), loadConfig(), playGameSound(), showPracticeFeedbackBubble() (+8 more)

### Community 5 - "Community 5"
Cohesion: 0.17
Nodes (16): handleBeginTask(), handlePracticeTap(), handleTaskComplete(), handleTaskTap(), loadConfig(), playGameSound(), showPracticeFB(), calculateMetrics() (+8 more)

### Community 6 - "Community 6"
Cohesion: 0.16
Nodes (14): getDashboardData(), getExerciseLogs(), getProfile(), getRecentTests(), getTestHistory(), getTestsByDisorder(), saveExerciseCompletion(), calculateOverallProgress() (+6 more)

### Community 7 - "Community 7"
Cohesion: 0.22
Nodes (13): beginTest(), clearAllTimers(), clearHesitationTimer(), finishTask(), handleResponse(), handleSelfCorrect(), handleUndo(), lockLandscape() (+5 more)

### Community 8 - "Community 8"
Cohesion: 0.23
Nodes (12): animateIn(), animateProgress(), bounceTap(), handleBack(), handleFinish(), handleNext(), handleSelect(), navigateTo() (+4 more)

### Community 9 - "Community 9"
Cohesion: 0.19
Nodes (8): createAdhdAssessment(), analyzeADHD(), getRiskLevel(), handleInformantSelection(), handleReactionTap(), handleSubmit(), seqLengthForLevel(), startMemoryRound()

### Community 10 - "Community 10"
Cohesion: 0.24
Nodes (11): animateIn(), animateProgress(), bounceTap(), handleBack(), handleFinish(), handleNext(), handleSelect(), handleSelectDiagnosis() (+3 more)

### Community 11 - "Community 11"
Cohesion: 0.28
Nodes (7): analyzeDysgraphia(), getRiskLevel(), uploadImageToCloudinary(), handleAnalyze(), handleSubmit(), pickImage(), takePhoto()

### Community 12 - "Community 12"
Cohesion: 0.29
Nodes (9): clearAllTimers(), clearHesitationTimer(), finishTest(), handleResponse(), handleSelfCorrect(), handleUndo(), recordResponse(), restoreOrientation() (+1 more)

### Community 13 - "Community 13"
Cohesion: 0.26
Nodes (8): createAsdAssessment(), analyzeASD(), getRiskLevel(), handleBack(), handleInformantSelection(), handleNext(), handleSelectOption(), handleSubmit()

### Community 14 - "Community 14"
Cohesion: 0.29
Nodes (10): animateIn(), animateProgress(), bounceTap(), handleBack(), handleFinish(), handleNext(), handleSelect(), isCurrentAnswered() (+2 more)

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (10): animateIn(), animateProgress(), bounceTap(), handleBack(), handleFinish(), handleNext(), handleSelect(), navigateTo() (+2 more)

### Community 16 - "Community 16"
Cohesion: 0.18
Nodes (3): handleChildSelect(), proceedWithTest(), Card()

### Community 17 - "Community 17"
Cohesion: 0.36
Nodes (9): calculateDailyOverallProgress(), calculateProgress(), getDailyCategoryProgress(), getDayProgress(), getMetricSummary(), getProgressColor(), getRiskColors(), getSelectedDateLogs() (+1 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Card()` connect `Community 16` to `Community 0`, `Community 3`, `Community 9`, `Community 11`, `Community 13`?**
  _High betweenness centrality (0.480) - this node is a cross-community bridge._
- **Why does `saveTestResult()` connect `Community 3` to `Community 11`, `Community 6`?**
  _High betweenness centrality (0.290) - this node is a cross-community bridge._
- **Why does `saveDyslexiaTaskResult()` connect `Community 0` to `Community 12`, `Community 7`?**
  _High betweenness centrality (0.228) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `saveDyslexiaTaskResult()` (e.g. with `finishTest()` and `finishTask()`) actually correct?**
  _`saveDyslexiaTaskResult()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `saveProfile()` (e.g. with `handleSaveName()` and `handleAddChild()`) actually correct?**
  _`saveProfile()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.09 - nodes in this community are weakly interconnected._