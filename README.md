# Cloud Study Buddy

**A free, interactive study application for the AWS Certified Cloud Practitioner (CLF-C02) exam.**

Cloud Study Buddy helps students prepare for AWS certification through practice questions, timed exams, answer explanations, and personal progress tracking.

The application is browser-based, mobile-friendly, and does not require an account.

**[Give Cloud Study Buddy a Try!](https://cloudstudybuddy.com)**

---

## **Features**

### **Study Mode**

Study at your own pace with immediate feedback.

- Choose a specific AWS exam domain or study across all domains.
- Select a session of **`10`**, **`20`**, **`50`**, or **`unlimited`** questions.
- Answer single-response and multiple-response questions.
- Check your answers and review detailed explanations.
- Access AWS documentation references for additional learning.
- Review missed questions and revisit previous answers.

Study Mode prioritizes questions you have not encountered before, helping you work through the available question bank.

### **Test Mode**

Practice answering questions under timed conditions.

Three formats are available:

| Format | Questions | Duration |
|---|---:|---:|
| Quick Practice | 7 | 10 minutes |
| Standard Practice | 20 | 30 minutes |
| Full Exam Simulation | 65 | 90 minutes |

Test Mode includes question navigation, the ability to mark questions for review, a countdown timer, and automatic submission when time expires.

After submitting a test, you can review your results, domain performance, and answer explanations.

***Practice scores are intended for study purposes and do not represent official AWS certification exam scores.***

### **Progress Tracking**

Monitor your learning progress across study sessions and practice exams.

The Progress page includes:

- Total Study Mode attempts and overall accuracy.
- Performance across the four AWS exam domains.
- Recent practice test results.
- Questions you previously answered incorrectly.
- A dedicated **`Practice Missed Questions`** feature.
- An option to clear your saved study history.

Correctly answering a previously missed question removes it from your active missed-question list while preserving your historical statistics.

---

## **Question Bank**

Cloud Study Buddy includes **683 practice questions** organized around the four AWS Certified Cloud Practitioner exam domains.

| Exam domain | Questions |
|---|---:|
| Cloud Concepts | 162 |
| Security and Compliance | 187 |
| Cloud Technology and Services | 196 |
| Billing, Pricing, and Support | 138 |
| **Total** | **683** |

Questions include explanations and references to official AWS documentation to support further learning.

The question bank is designed for educational practice. It is not an official AWS question bank and does not contain actual certification exam questions.

---

## **Saving Your Progress**

**Cloud Study Buddy saves your learning activity locally in your browser.**<br>
**No account, login, or cloud synchronization is required.**

Your browser stores:

- Study question attempts and accuracy.
- Completed practice test results.
- Previously encountered questions.
- Questions requiring additional practice.
- Your selected appearance theme.

### Important limitations

- Progress is specific to your browser and device.
- Progress does not automatically synchronize between computers or phones.
- Clearing browser storage or using private browsing may erase saved progress.
- You can use **`Clear Study Buddy History`** on the **`Progress`** page to remove saved learning activity without changing your appearance preference.

Cloud Study Buddy does not require you to provide personal information to use its study features.

### Website analytics

Cloud Study Buddy uses [GoatCounter](https://www.goatcounter.com/) on **https://cloudstudybuddy.com** to count visits to `Home`, `Study`, `Test`, and `Progress`. The app sends only the page path and a random value that prevents browsers from caching the request.

Analytics exclude question IDs, answers, scores, study history, URL query strings, and referring pages. As with other web requests, GoatCounter receives your IP address and browser headers. See [GoatCounter's privacy policy](https://www.goatcounter.com/help/privacy) for how it processes this information.

---

## **Reporting Question Issues**

If you discover a possible error in a question, select **Report Issue With Question** while viewing it.

You can report incorrect answers, explanations, confusing wording, outdated information, or another concern.

The application prepares a GitHub issue containing the question information and your description. You can review it before submitting.

**A GitHub account is required to submit an issue.** GitHub issues are publicly visible, so avoid including personal or sensitive information.

You can also visit the [GitHub Issues page](https://github.com/jk377y/Cloud-Study-Buddy/issues) directly.

---

## **Running the Application Locally**

Cloud Study Buddy is an open-source application built with React, JavaScript, and Vite.

If you'd like to explore the code or run the application on your own computer, you'll need Git, Node.js, and npm.

### 1. Clone the repository

```bash
git clone https://github.com/jk377y/Cloud-Study-Buddy.git
cd Cloud-Study-Buddy
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

The application is static and does not require a backend server, database, or AWS account to run locally.

---

## **Technology**

Cloud Study Buddy uses:

- **React** for the user interface.
- **JavaScript** for application behavior.
- **Vite** for development and production builds.
- **React Router** for navigation.
- **Browser localStorage** for saving progress.
- **GitHub Pages** for static website hosting.

The application does not require an application server or external database.

---

## **License**

Cloud Study Buddy is released under the [MIT License](LICENSE).

Copyright © 2026 James Kelly.

## **Disclaimer**

Cloud Study Buddy is an independent educational project. It is not affiliated with, endorsed by, or sponsored by Amazon Web Services (AWS).

AWS and AWS Certified Cloud Practitioner are trademarks of Amazon.com, Inc. or its affiliates.

Use this application as a supplemental learning resource alongside official AWS documentation and other certification preparation materials.

---

**Website:** https://cloudstudybuddy.com

**Source code:** https://github.com/jk377y/Cloud-Study-Buddy

**Contact:** jk377y.code@gmail.com

**Portfolio Website:** https://jk377y.dev/