# Graph Report - C:\Users\Admin\Downloads\neurotrack  (2026-05-04)

## Corpus Check
- 53 files · ~51,156 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 142 nodes · 161 edges · 11 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Authentication|Authentication]]
- [[_COMMUNITY_Dashboard Data|Dashboard Data]]
- [[_COMMUNITY_Dyslexia Testing|Dyslexia Testing]]
- [[_COMMUNITY_Gemini Results Analysis|Gemini Results Analysis]]
- [[_COMMUNITY_ADHD Testing|ADHD Testing]]
- [[_COMMUNITY_Progress Tracking|Progress Tracking]]
- [[_COMMUNITY_Profile and Streaks|Profile and Streaks]]
- [[_COMMUNITY_Onboarding and Setup|Onboarding and Setup]]
- [[_COMMUNITY_ASD Testing|ASD Testing]]
- [[_COMMUNITY_Dysgraphia Testing|Dysgraphia Testing]]
- [[_COMMUNITY_Main Navigation Layout|Main Navigation Layout]]

## God Nodes (most connected - your core abstractions)
1. `signUp()` - 6 edges
2. `signInWithGoogle()` - 6 edges
3. `saveProfile()` - 6 edges
4. `getDashboardData()` - 6 edges
5. `analyzeDyslexia()` - 6 edges
6. `useAuth()` - 4 edges
7. `explainResult()` - 4 edges
8. `analyzeADHD()` - 4 edges
9. `analyzeASD()` - 4 edges
10. `analyzeDysgraphia()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `handleGoogleLogin()` --calls--> `signInWithGoogle()`  [INFERRED]
  app/(auth)/login.tsx → services/firebase/auth.ts
- `handleSave()` --calls--> `saveProfile()`  [INFERRED]
  app/(auth)/profile-setup.tsx → services/firebase/firestore.ts
- `handleSignup()` --calls--> `signUp()`  [INFERRED]
  app/(auth)/signup.tsx → services/firebase/auth.ts
- `handleGoogleSignup()` --calls--> `signInWithGoogle()`  [INFERRED]
  app/(auth)/signup.tsx → services/firebase/auth.ts
- `handleSubmit()` --calls--> `analyzeDyslexia()`  [INFERRED]
  app/tests/dyslexia.tsx → services/scoring/dyslexia.ts

## Communities (29 total, 1 thin omitted)

### Community 0 - "Authentication"
Cohesion: 0.17
Nodes (10): handleEmailContinue(), handleGoogleLogin(), handleGoogleSignup(), handleSignup(), createBlankProfile(), getUserProfile(), setupAuthListener(), signIn() (+2 more)

### Community 1 - "Dashboard Data"
Cohesion: 0.17
Nodes (10): getDashboardData(), getExerciseLogs(), getProfile(), getRecentTests(), getTestHistory(), getTestsByDisorder(), saveExerciseCompletion(), loadData() (+2 more)

### Community 2 - "Dyslexia Testing"
Cohesion: 0.22
Nodes (8): analyzeDyslexia(), compareSpelling(), compareTexts(), getRiskLevel(), transcribeAudio(), handleSubmit(), stopRecording(), Card()

### Community 3 - "Gemini Results Analysis"
Cohesion: 0.24
Nodes (6): saveTestResult(), fetchExplanation(), handleSaveAndContinue(), callGemini(), explainResult(), RiskMeter()

### Community 4 - "ADHD Testing"
Cohesion: 0.25
Nodes (6): analyzeADHD(), getRiskLevel(), handleReactionTap(), handleSubmit(), seqLengthForLevel(), startMemoryRound()

### Community 5 - "Progress Tracking"
Cohesion: 0.24
Nodes (3): calculateDailyOverallProgress(), getDailyCategoryProgress(), getSelectedDateLogs()

### Community 6 - "Profile and Streaks"
Cohesion: 0.22
Nodes (4): signOut(), calculateStreakAndPoints(), buildDaysList(), getDaysInCurrentMonth()

### Community 7 - "Onboarding and Setup"
Cohesion: 0.39
Nodes (5): handleFinish(), handleNext(), validateStep(), handleSave(), saveProfile()

### Community 8 - "ASD Testing"
Cohesion: 0.32
Nodes (3): analyzeASD(), getRiskLevel(), handleSubmit()

### Community 9 - "Dysgraphia Testing"
Cohesion: 0.38
Nodes (3): analyzeDysgraphia(), getRiskLevel(), handleSubmit()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `saveProfile()` connect `Onboarding and Setup` to `Dashboard Data`, `Profile and Streaks`?**
  _High betweenness centrality (0.191) - this node is a cross-community bridge._
- **Why does `signOut()` connect `Profile and Streaks` to `Authentication`?**
  _High betweenness centrality (0.135) - this node is a cross-community bridge._
- **Why does `saveTestResult()` connect `Gemini Results Analysis` to `Dashboard Data`?**
  _High betweenness centrality (0.135) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `signUp()` (e.g. with `handleEmailContinue()` and `handleSignup()`) actually correct?**
  _`signUp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `signInWithGoogle()` (e.g. with `handleGoogleLogin()` and `handleGoogleSignup()`) actually correct?**
  _`signInWithGoogle()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `saveProfile()` (e.g. with `handleFinish()` and `handleSave()`) actually correct?**
  _`saveProfile()` has 2 INFERRED edges - model-reasoned connections that need verification._