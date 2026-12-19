import { useState, useEffect, useRef } from 'react';
import { LoaderCircle, Send } from 'lucide-react';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

interface Message {
  type: 'question' | 'answer';
  number: number;
  question: string;
  answer?: string;
}

export function FAQ({ token }: { token: string }) {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchFAQs = async () => {
      try {
        const response = await fetch('/api/faq', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (!response.ok) throw new Error('Failed to load FAQs');
        const data = await response.json();
        setFaqs(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load FAQs');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchFAQs();
    }
  }, [token]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const questionNumber = parseInt(input.trim(), 10);
    if (isNaN(questionNumber) || questionNumber < 1 || questionNumber > faqs.length) {
      setError(`Please enter a number between 1 and ${faqs.length}`);
      setInput('');
      return;
    }

    const selectedFaq = faqs[questionNumber - 1];
    setMessages((prev) => [
      ...prev,
      {
        type: 'question',
        number: questionNumber,
        question: selectedFaq.question,
      },
      {
        type: 'answer',
        number: questionNumber,
        question: selectedFaq.question,
        answer: selectedFaq.answer,
      },
    ]);
    setInput('');
    setError('');
  };

  if (loading) {
    return (
      <div className="faq-container">
        <div className="faq-loading">
          <LoaderCircle className="spin" size={30} />
          <h3>Loading FAQs</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="faq-container">
      <div className="faq-content">
        <div className="faq-header">
          <div>
            <h2>Frequently Asked Questions</h2>
            <p>Enter a question number (1-{faqs.length}) to view the answer</p>
          </div>
          <div className="faq-list-preview">
            <div className="question-list">
              {faqs.map((faq, index) => (
                <div key={faq.id} className="question-item">
                  <span className="question-number">{index + 1}</span>
                  <span className="question-text">{faq.question}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="faq-chat">
          <div className="chat-messages" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="chat-empty">
                <p>Ask a question by entering its number (1-{faqs.length})</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`chat-message ${msg.type}`}
                >
                  {msg.type === 'question' ? (
                    <div className="message-content">
                      <span className="message-number">{msg.number}</span>
                      <div className="message-text">
                        <strong>{msg.question}</strong>
                      </div>
                    </div>
                  ) : (
                    <div className="message-content">
                      <div className="message-text answer-text">
                        {msg.answer}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSubmit} className="faq-form">
            <div className="form-group">
              <input
                type="number"
                min="1"
                max={faqs.length}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setError('');
                }}
                placeholder={`Enter question number (1-${faqs.length})`}
                className="faq-input"
                autoFocus
              />
              <button type="submit" className="send-button" aria-label="Send">
                <Send size={18} />
              </button>
            </div>
            {error && <p className="form-error">{error}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
