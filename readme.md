# 🎙️ AI Mock Interview Platform

An AI-powered mock interview platform that helps students and job seekers prepare for technical interviews through interactive practice sessions, AI-generated questions, voice-based conversations, and personalized feedback.

## ✨ Features

- **User Authentication:** Secure user registration and login.
- **Personalized Interviews:** Practice interviews based on your preferred job role and topics.
- **Multiple Interview Categories:** Practice General, Python, and React interviews.
- **AI-Generated Questions:** Generate relevant interview questions for practice.
- **Voice-Based Interviews:** Answer interview questions using your voice.
- **Speech-to-Text:** Convert spoken answers into text for evaluation.
- **Text-to-Speech:** Enable the voice assistant to speak interview questions aloud.
- **AI-Powered Feedback:** Analyze answers and provide personalized improvement suggestions.
- **Performance Scores:** View scores from completed practice sessions.
- **Interview History:** View previous interview attempts and their results.
- **Interview Details:** Review the available details of completed interviews.
- **Retake Interviews:** Start another practice attempt for a selected interview category.
- **Resume Analysis:** Access the resume analysis feature.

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
- **AI Integration:** AI APIs for generating interview questions and evaluating user answers.
- **Speech Recognition (Speech-to-Text):** Converts the user's spoken answers into text.
- **Speech Synthesis (Text-to-Speech):** Enables the voice assistant to speak interview questions aloud.

*Note: The specific AI provider and voice APIs depend on the technologies integrated into the application. List these as implemented features only after they are working.*

## 📁 Project Structure

```text
ai-interview-platform/
│
├── client/
│   ├── app/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── lib/
│   ├── public/
│   ├── package.json
│   └── README.md
│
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
│
├── .gitignore
└── readme.md
```

*The structure is based on the visible folders in VS Code; adjust any filenames or folders that differ in your actual project.*

## ⚙️ Prerequisites

Before running the project, make sure you have:

- Node.js and npm installed.
- MongoDB or a MongoDB Atlas database.
- An AI API key, if required by your implementation.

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

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
AI_API_KEY=your_ai_api_key
```

Use the exact environment variable names required by your backend. Remove any variables that your application does not use, and never commit real credentials.

Start the backend:

```bash
npm run dev
```

This assumes your `server/package.json` contains a `dev` script.

### 3. Set Up the Frontend

Open a new terminal from the project root:

```bash
cd client
npm install
```

Configure the frontend API URL in the environment file if your Axios configuration uses an environment variable:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Use the actual variable name expected by your Axios configuration.

Start the frontend:

```bash
npm run dev
```

Open the URL displayed in the terminal, typically:

http://localhost:3000

## 🔄 How It Works

1. **Register or Login:** Create an account or sign in.
2. **Select an Interview:** Choose General, Python, or React.
3. **Start Practicing:** Answer interview questions.
4. **Submit Answers:** Provide answers through the available input method.
5. **AI Evaluation:** Evaluate answers using the configured AI service, if implemented.
6. **View Results:** Review the available scores and feedback.
7. **Interview History:** View previous interview attempts and their results.
8. **Retake an Interview:** Start a new practice attempt.

## 🎤 Voice Interview Workflow

The planned voice interview workflow is:

1. The voice assistant greets the user.
2. It asks for interview preferences, such as job role, experience level, and topics.
3. It asks questions one at a time.
4. The user answers using a microphone.
5. Speech recognition converts the answers into text.
6. An AI service evaluates the answers.
7. The assistant provides feedback, strengths, weaknesses, and suggestions for improvement.

## 🔐 Security

- Store database credentials and API keys in environment variables.
- Never upload `.env` files to GitHub.
- Validate authentication tokens on protected backend routes.
- Validate user input on the frontend and backend.
- Handle expired or invalid tokens appropriately.
- Request microphone permission before recording voice responses.
- Avoid exposing sensitive user information in API responses.

## 🌱 Future Enhancements

- Real-time conversational AI interviews.
- Resume-based personalized interview questions.
- Coding interviews with an integrated code editor.
- Additional technical interview categories.
- Detailed performance analytics.
- Downloadable interview feedback reports.
- Multilingual voice interviews.

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Commit and push your changes.
5. Open a pull request.

## 📄 License

This project is intended for educational and portfolio purposes. Add a `LICENSE` file if you choose to distribute it under a specific open-source license.
