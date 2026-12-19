import { useState } from 'react';
import { createRiskPredictor } from './ml/riskModel';
import type { PetProfile } from './ml/riskModel';

interface TestFixtures {
  tolerance: number;
  profiles: PetProfile[];
  expected_probabilities: number[];
}

interface TestResult {
  id: number;
  expected: number;
  actual: number;
  difference: number;
  passed: boolean;
}

function App() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [inferenceTime, setInferenceTime] = useState(0);

  async function runTests() {
    setRunning(true);
    setError('');
    setResults([]);

    try {
      const response = await fetch(
        `${import.meta.env.BASE_URL}models/furbridge_test_cases.json`
      );

      if (!response.ok) {
        throw new Error('Unable to load test cases');
      }

      const fixtures: TestFixtures = await response.json();

      const predictRisk = await createRiskPredictor();

      const testResults: TestResult[] = [];

      const start = performance.now();

      for (let i = 0; i < fixtures.profiles.length; i++) {
        const expected = fixtures.expected_probabilities[i];
        const actual = await predictRisk(fixtures.profiles[i]);

        const difference = Math.abs(expected - actual);

        testResults.push({
          id: i + 1,
          expected,
          actual,
          difference,
          passed: difference < fixtures.tolerance
        });
      }

      setInferenceTime(performance.now() - start);
      setResults(testResults);

    } catch (err) {
      setError(
        err instanceof Error ? err.message : String(err)
      );
    } finally {
      setRunning(false);
    }
  }

  return (
    <main style={{ padding: 40, maxWidth: 1000 }}>
      <h1>FurBridge AI</h1>

      <h2>Browser ML Validation</h2>

      <button onClick={runTests} disabled={running}>
        {running ? 'Running tests...' : 'Run ML Tests'}
      </button>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {results.length > 0 && (
        <>
          <h3>
            {results.filter(r => r.passed).length}
            {' / '}
            {results.length} tests passed
          </h3>

          <p>
            Average inference time:{' '}
            {(inferenceTime / results.length).toFixed(2)} ms
          </p>

          <table cellPadding={12}>
            <thead>
              <tr>
                <th>Test</th>
                <th>Python</th>
                <th>Browser</th>
                <th>Difference</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {results.map(result => (
                <tr key={result.id}>
                  <td>{result.id}</td>
                  <td>{result.expected.toFixed(6)}</td>
                  <td>{result.actual.toFixed(6)}</td>
                  <td>{result.difference.toExponential(2)}</td>
                  <td>{result.passed ? 'PASS' : 'FAIL'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}

export default App;