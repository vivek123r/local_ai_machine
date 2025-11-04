"use client";
import React from "react";


function App() {
  const [inputText, setInputText] = React.useState('');
  const [submittedText, setSubmittedText] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [errorDetails, setErrorDetails] = React.useState(null);
  
  const handleChange = (event) => {
    setInputText(event.target.value);
  };
  
  const handleSubmit = (event) => {
    event.preventDefault();
    const API_ENDPOINT = 'http://localhost:11434/api/generate';
    setLoading(true);
    setErrorDetails(null);
    
    async function generateCode(userPrompt) {
      try {
        console.log('Sending request to:', API_ENDPOINT);
        console.log('Request payload:', {
          model: 'codellama:7b-instruct',
          prompt: userPrompt,
          stream: false,
          options: { temperature: 0.7 }
        });
        
        const response = await fetch(API_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'codellama:7b-instruct',
            prompt: userPrompt,
            stream: true,
            options: {
              temperature: 0.7
            }
          }),
        });
        
        if (!response.ok) {
          throw new Error(`Server responded with status: ${response.status} ${response.statusText}`);
        }
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulatedText = '';
        
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          try {
            const lines = chunk.split('\n').filter(line => line.trim());
            
            for (const line of lines) {
              const parsedChunk = JSON.parse(line);
              if (parsedChunk.response) {
                accumulatedText += parsedChunk.response;
                setSubmittedText(accumulatedText);
              }
            }
          } catch (e) {
            console.error('Error parsing chunk:', e);
          }
        }

      } catch (error) {
        console.error('Error calling Code Llama API:', error);
        setSubmittedText('Error: Could not generate response');
        setErrorDetails({
          message: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString()
        });
      } finally {
        setLoading(false);
      }
    }
    
    generateCode(inputText);
    setInputText('');
  };

  const checkOllamaStatus = async () => {
    try {
      const response = await fetch('http://localhost:11434/api/version', {
        method: 'GET'
      });
      
      if (response.ok) {
        const data = await response.json();
        setSubmittedText(`Ollama is running! Version: ${data.version}`);
        return true;
      } else {
        setSubmittedText(`Ollama API endpoint is reachable but returned status: ${response.status}`);
        return false;
      }
    } catch (error) {
      setSubmittedText(`Failed to connect to Ollama: ${error.message}. Make sure Ollama is running on your machine.`);
      return false;
    }
  };

  return (
    <div className="app-container">
      <h1 className="text-center text-4xl font-bold p-13 bg-gray-700/20">Ollama Code Generation</h1>
      
      <div className="action-buttons text-center m-4 w-60 bg-gray-700/20 p-4 rounded-lg hover:bg-red-700">
        <button onClick={checkOllamaStatus} type="button" className="active:scale-95 transition text-white font-semibold">
          Check Ollama Connection
        </button>
      </div>
      
      <form onSubmit={handleSubmit} className="bg-gray-700/20 m-5 rounded-lg p-4 flex flex-col gap-4">
        <h2 className="text-center text-2xl font-semibold p-4">Enter your prompt here</h2>
        <input 
          type="text" 
          onChange={handleChange} 
          value={inputText} 
          placeholder="Describe the code you want to generate..."
          className="p-2 rounded-lg flex-grow bg-white text-black h-25 opacity-80"
        />
        <button type="submit" disabled={loading} className="action-buttons text-center m-4 w-60 bg-red-800 p-4 rounded-lg hover:bg-red-700">
          {loading ? 'Processing...' : 'Generate Code'}
        </button>
      </form>
      
      <div className="output-container m-5 p-4 bg-gray-800/20">
        <h3>Generated Response:</h3>
        <textarea 
          rows="10" 
          cols="50" 
          value={submittedText} 
          readOnly
          className="p-4 bg-gray-700/20 text-white text-2xl rounded-lg h-100 container m-5"
        ></textarea>
      </div>
      
      {errorDetails && (
        <div className="error-details" style={{ marginTop: '20px', color: 'red', border: '1px solid red', padding: '10px' }}>
          <h4>Error Details:</h4>
          <p><strong>Message:</strong> {errorDetails.message}</p>
          <p><strong>Time:</strong> {errorDetails.timestamp}</p>
          <p><strong>Troubleshooting:</strong></p>
          <ul>
            <li>Verify Ollama is running: <code>ollama serve</code> in terminal</li>
            <li>Check if the model is downloaded: <code>ollama list</code></li>
            <li>Try downloading the model: <code>ollama pull codellama:7b-instruct</code></li>
            <li>Check firewall settings if applicable</li>
          </ul>
        </div>
      )}
    </div>
  );
}

export default App;
