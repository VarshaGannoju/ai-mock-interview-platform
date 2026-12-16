# AI Mock Interview Platform

An AI-powered mock interview platform that helps students and job seekers prepare for technical interviews through personalized, company-wise, role-based, and experience-level-based mock interviews. The platform supports voice-based interactions, AI-generated questions, answer evaluation, performance analytics, and interview history.

## ✨ Features

- **User Authentication:** Secure user registration and login using JWT authentication.
- **Company-Wise Interviews:** Prepare for interviews targeting Google, Amazon, Microsoft, Meta, Netflix, Flipkart, TCS / Service-Based companies, and Startup / Product-Based companies.
- **Custom Company Selection:** Enter a custom company name to personalize interview preparation.
- **Role-Based Interviews:** Practice interviews tailored to your selected job role, such as Backend Developer or Software Developer.
- **Experience-Based Interviews:** Choose an experience level: Fresher, Junior, Mid, or Senior.
- **AI-Generated Questions:** Generate interview questions based on the selected company, role, and experience level.
- **Personalized Interview Styles:** Adapt interview prompts and questions to the selected interview context.
- **Multiple Interview Domains:** Explore available interview domains and choose a suitable practice area.
- **Voice-Based Interviews:** Interact with the interview assistant using voice.
- **Speech-to-Text:** Convert spoken answers into text for processing and evaluation.
- **Text-to-Speech:** Let the voice assistant speak interview questions aloud.
- **AI-Powered Feedback:** Evaluate interview answers and provide relevant feedback and improvement suggestions.
- **Performance Analytics:** Track interview scores and review performance trends.
- **Interview History:** View previous interview attempts and their results.
- **Interview Details:** Review company, job role, experience level, and other available session details.
- **Retake Interviews:** Repeat an interview while preserving the selected company, role, and experience level.
- **Resume Analysis:** Access resume analysis functionality.
- **Responsive Landing Page:** Navigate between Features, How It Works, and Domains using smooth scrolling and section-aware navigation.

## 🛠️ Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Axios

### Backend
- Node.js
- Express.js
- REST APIs

### Database and Authentication
- MongoDB
- Mongoose
- JSON Web Tokens (JWT)

### AI and Voice Technologies
- AI API integration for interview question generation and answer evaluation
- Browser Speech Recognition for speech-to-text, where supported
- Browser Speech Synthesis for text-to-speech

## 🏗️ Project Architecture

The application follows a client-server architecture.

- **Frontend:** Provides the landing page, authentication, interview configuration, voice interview interface, session history, and analytics.
- **Backend:** Handles authentication, interview setup, question generation, answer submission, session retrieval, and analytics through REST APIs.
- **Database:** Stores user and interview session information using MongoDB and Mongoose.
- **AI Integration:** Personalizes interview prompts and questions according to the selected company, role, and experience level.

## 📁 Project Structure

```text
ai-interview-platform/
├── client/
│   ├── app/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── lib/
│   ├── public/
│   ├── package.json
│   └── README.md
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── index.js
│   ├── package.json
│   └── readme.md
├── .gitignore
└── readme.md
```

*The structure above is illustrative. Actual filenames and folders may vary.*

## ⚙️ Prerequisites

- Node.js and npm
- MongoDB or a MongoDB Atlas database
- Required AI API credentials, if applicable to your configuration

## 🚀 Installation and Setup

### 1. Clone the Repository

```bash
git clone <your-github-repository-url>
cd ai-interview-platform
```

Replace the placeholder with your actual GitHub repository URL.

### 2. Set Up the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory and configure the environment variables required by your implementation.

Example:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
AI_API_KEY=your_ai_api_key
```

Use the exact variable names expected by your backend. Remove variables that your application does not use. Never commit real credentials.

Start the backend:

```bash
npm run dev
```

This command assumes the backend package defines a `dev` script.

### 3. Set Up the Frontend

Open another terminal from the project root:

```bash
cd client
npm install
```

Configure the frontend API URL using the environment variable expected by your application. For example:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL shown in your terminal, typically:

http://localhost:3000

## 🔄 How It Works

1. **Register or Login:** Create an account or authenticate.
2. **Choose an Interview Context:** Select a target company or choose a general interview.
3. **Select a Job Role:** Specify the role you want to prepare for.
4. **Choose Experience Level:** Select Fresher, Junior, Mid, or Senior.
5. **Personalize the Interview:** The platform uses the selected company, role, and experience level to tailor interview prompts and questions.
6. **Start the Interview:** Answer questions through the available text or voice interface.
7. **Submit Answers:** Provide responses for evaluation.
8. **Receive Feedback:** Review the available AI-generated feedback and scores.
9. **Track Progress:** Explore interview history, session details, and performance analytics.
10. **Retake the Interview:** Practice again with the relevant interview settings preserved.

## 🏢 Company-Wise Interview Preparation

The platform supports the following company presets:

| Company / Category | Purpose |
|---|---|
| Google | Company-focused interview practice |
| Amazon | Company-focused interview practice |
| Microsoft | Company-focused interview practice |
| Meta | Company-focused interview practice |
| Netflix | Company-focused interview practice |
| Flipkart | Company-focused interview practice |
| TCS / Service-Based | Service-company interview preparation |
| Startup / Product-Based | Product-company and startup interview preparation |
| Custom Company | User-defined company interview preparation |

Interview content is tailored to the selected company and job role. Generated questions are practice material and are not guaranteed to match actual company interview questions.

## 🎤 Voice Interview Workflow

1. The voice assistant greets the candidate.
2. The candidate selects interview preferences.
3. The assistant asks questions one at a time.
4. The candidate responds using the microphone, where supported.
5. Speech recognition converts spoken responses into text.
6. The configured AI service processes answers and generates feedback.
7. The candidate reviews the results and improvement suggestions.

Microphone access and browser compatibility may be required for voice features.

## 📊 Performance Tracking

The platform provides access to available interview performance information, including:

- Previous interview sessions
- Interview scores and score progression
- Company, role, and experience-level details
- Individual session details
- Options to retake previous interviews

The information shown depends on the data available for each session.

## 🔐 Security

- Store database credentials, JWT secrets, and AI API keys in environment variables.
- Never commit `.env` files or real credentials to GitHub.
- Protect private backend endpoints with authentication middleware.
- Validate user input on both the frontend and backend.
- Handle invalid or expired authentication tokens appropriately.
- Request microphone permission before recording voice responses.
- Avoid exposing sensitive user information in API responses.

## 🧪 Verification

The following checks were reported for the implemented company-wise interview updates:

- TypeScript validation using `npx tsc --noEmit`
- Backend JavaScript syntax checks
- Frontend production build
- API verification for company presets and interview recommendations
- Verification that company information is saved with interview sessions
- Verification of interview history and analytics responses

## 🌱 Future Enhancements

- Resume-based personalized interview questions
- Coding interviews with an integrated code editor
- Downloadable interview feedback reports
- Additional technical interview domains
- Multilingual voice interviews
- More detailed skill-gap analysis and learning recommendations

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Commit and push your changes.
5. Open a pull request.

## 📄 License

This project is intended for educational and portfolio purposes. Add a `LICENSE` file if you choose to distribute it under a specific open-source license.
