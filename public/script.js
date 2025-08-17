const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const sendButton = form.querySelector('button');

// To provide context, we'll store the conversation history.
let conversationHistory = [];

/**
 * Appends a new message to the chat box and returns the created element.
 * @param {string} sender - The sender of the message, e.g., 'user' or 'bot'.
 * @param {string} text - The message content.
 * @returns {HTMLElement} The message element that was appended to the chat box.
 */
function appendMessage(sender, text) {
  const messageElement = document.createElement('div');
  messageElement.classList.add('message', sender);
  messageElement.textContent = text;
  chatBox.appendChild(messageElement);
  // Auto-scroll to the latest message
  chatBox.scrollTop = chatBox.scrollHeight;
  return messageElement;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) {
    return;
  }

  // Disable form controls to prevent multiple submissions
  input.disabled = true;
  sendButton.disabled = true;

  // 1. Add the user's message to the chat box and history
  appendMessage('user', userMessage);
  // For the Gemini API, the role for the user is 'user'
  conversationHistory.push({ role: 'user', content: userMessage });
  input.value = '';

  // 2. Show a temporary "Thinking..." bot message
  const thinkingMessageElement = appendMessage('bot', 'Gemini is thinking...');

  try {
    // 3. Send the user's message to the backend
    // 3. Send the entire conversation history to the backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: conversationHistory,
      }),
    });

    if (!response.ok) {
      // Handle HTTP errors (e.g., 500, 404)
      // Try to get a specific error message from the server's JSON response
      const errorData = await response.json().catch(() => null);
      const errorMessage = errorData?.error || `Server responded with status: ${response.status}`;
      throw new Error(errorMessage);
    }

    const data = await response.json();
    
    // 4. Replace the "Thinking..." message with the AI's reply
    if (data && data.result) {
      thinkingMessageElement.textContent = data.result;
      // For the Gemini API, the role for the AI is 'model'
      conversationHistory.push({ role: 'model', content: data.result });
    } else {
      // 5. Handle cases where the response is ok but there's no result
      thinkingMessageElement.textContent = 'Sorry, no response received.';
      // Remove the last user message from history if the bot fails to respond
      conversationHistory.pop();
    }
  } catch (error) {
    console.error('Error fetching AI response:', error);
    // 5. Handle network errors or if the fetch fails
    thinkingMessageElement.textContent = `Failed to get response: ${error.message}`;
    // Remove the last user message from history as the request failed
    conversationHistory.pop();
  } finally {
    // Re-enable form controls
    input.disabled = false;
    sendButton.disabled = false;
    input.focus();
  }
});
