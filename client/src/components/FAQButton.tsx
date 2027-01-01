import { useState, useEffect, useRef } from 'react';
import { CircleHelp, X, Send, LoaderCircle } from 'lucide-react';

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

// Demo FAQs - always available
const demoFAQs: FAQItem[] = [
  { id: '1', question: 'How do I create a new job?', answer: 'Click the "New job" button at the top. Fill in the job title, department, location, and required skills. Set the weighting for skills, experience, projects, and education.' },
  { id: '2', question: 'How do I upload candidate CVs?', answer: 'Click "Upload CV" and select PDF or DOCX files. The system will extract candidate information automatically and calculate a score based on your job criteria.' },
  { id: '3', question: 'What do the scores mean?', answer: 'Scores are calculated based on how well candidates match your job criteria. A higher score means better match, but you should always review the evidence before making decisions.' },
  { id: '4', question: 'Can I export results?', answer: 'Yes! Click the "Export to CSV" button to download a spreadsheet with candidate names, scores, and eligibility status that you can share with your team.' },
  { id: '5', question: 'Is my data private?', answer: 'Yes. In demo mode, all data stays in your browser. When logged in, CVs are securely stored and only accessible to your account.' }
];

export function FAQButton({ token }: { token: string }) {
  const [faqs, setFaqs] = useState<FAQItem[]>(demoFAQs);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    
    // In demo mode or without token, use demo FAQs
    if (!token) {
      setFaqs(demoFAQs);
      setLoading(false);
      return;
    }

    // Try to fetch from API if token is available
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
        // Fall back to demo FAQs on error
        setFaqs(demoFAQs);
      } finally {
        setLoading(false);
      }
    };

    fetchFAQs();
  }, [token, open]);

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

  if (!open) {
    return (
      <button
        className="faq-floating-button"
        onClick={() => setOpen(true)}
        aria-label="Open FAQ"
        title="FAQ"
      >
        <CircleHelp size={20} />
        <span>FAQ</span>
      </button>
    );
  }

  return (
    <div className="faq-floating-modal">
      <div className="faq-modal-header">
        <h3>Help & FAQ</h3>
        <button
          className="icon-button"
          aria-label="Close FAQ"
          onClick={() => setOpen(false)}
        >
          <X size={20} />
        </button>
      </div>

      {loading ? (
        <div className="faq-loading-state">
          <LoaderCircle className="spin" size={24} />
          <p>Loading FAQs</p>
        </div>
      ) : (
        <>
          <div className="faq-modal-content">
            <div className="chat-messages" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="chat-empty">
                  <div className="faq-intro">
                    <p><strong>Quick answers to common questions</strong></p>
                    <div className="question-list-modal">
                      {faqs.map((faq, index) => (
                        <div key={faq.id} className="question-item-modal">
                          <span className="question-number-modal">{index + 1}</span>
                          <span className="question-text-modal">{faq.question}</span>
                        </div>
                      ))}
                    </div>
                    <p className="faq-hint">Enter a number 1-{faqs.length} to see the answer</p>
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div key={idx} className={`chat-message ${msg.type}`}>
                    {msg.type === 'question' ? (
                      <div className="message-content">
                        <span className="message-number">{msg.number}</span>
                        <div className="message-text">
                          <strong>{msg.question}</strong>
                        </div>
                      </div>
                    ) : (
                      <div className="message-content">
                        <div className="message-text answer-text">{msg.answer}</div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="faq-modal-form">
            <div className="form-group-modal">
              <input
                type="number"
                min="1"
                max={faqs.length}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setError('');
                }}
                placeholder={`1-${faqs.length}`}
                className="faq-input-modal"
                autoFocus
              />
              <button type="submit" className="send-button-modal" aria-label="Send">
                <Send size={16} />
              </button>
            </div>
            {error && <p className="form-error-modal">{error}</p>}
          </form>
        </>
      )}
    </div>
  );
}
