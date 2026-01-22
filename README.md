# LOCAL-AI-CHATBOT-USING-LANGCHAIN-OLLAMA
This project is a local AI chatbot / question-answering application
built using Python, LangChain, and Ollama with the phi3:mini model.
The project runs completely offline after setup.
No API keys are required.
----------------------
TECH STACK USED
----------------------
- Python
- LangChain
- Ollama
- phi3:mini (LLM)
- Flask (for running the app)
---------------------
SYSTEM REQUIREMENTS
----------------------
OS:
- Windows 

Python:
- Python 3.10 or 3.11 
- Python 3.12 
---------------------
INSTALLATION STEPS
----------------------
STEP 1: Install Python
----------------------
Download Python 3.10 or 3.11 from:
https://www.python.org/downloads/

Verify installation:
python --version
STEP 2: Install Ollama
----------------------
Download and install Ollama from:
https://ollama.com

Verify installation:
ollama --version

STEP 3: Download AI Model
------------------------
Pull the required model:
ollama pull phi3:mini

(Optional test):
ollama run phi3:mini

STEP 4: Clone the Repository
----------------------------
git clone <your-github-repository-url>
cd <project-folder>

STEP 5: Create Virtual Environment
----------------------------------
python -m venv venv

Activate virtual environment:
Windows:
venv\Scripts\activate
Linux / macOS:
source venv/bin/activate

----------------------
PYTHON DEPENDENCIES
----------------------
The following packages are required and listed in requirements.txt:

langchain
langchain-community
langchain-core
ollama
flask
python-dotenv

CREATE .env FILE
----------------------
STEP 1:
In the project root directory, create a file named: .env
add this :

LANGCHAIN_API_KEY="your langchain API key "
LANGCHAIN_TRACING_V2=true
LANGCHAIN_PROJECT=QnA-AI-Agent
----------------------
HOW TO RUN THE PROJECT
----------------------
STEP 6: Start Ollama
--------------------
Make sure Ollama is running in the background:
ollama serve

(Note: Ollama usually starts automatically)

STEP 7: Run the Application
---------------------------
python app.py

If the project uses Flask, open the browser:
http://127.0.0.1:5000
----------------------
MODEL CONFIGURATION
----------------------
Model Name: phi3:mini
Provider: Ollama

====================================================
END OF FILE
