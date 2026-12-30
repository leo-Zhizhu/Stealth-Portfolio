import { useState } from 'react';
import { Switch, Trace } from '../LangAlpha/Trace';

// A synthetic quarter. A different set of expectations changes just one
// company's possible outcome. Rank it with the same min/max convention as Q4.
const peers = [-6, -4, -2, -1.4, -.5, .4, 1.2, 2.4, 4, 5.2];

export function Prediction() {
  const [scenario, setScenario] = useState(1);
  const expected = scenario ? 110 : 102;
  const reaction = scenario ? -3 : 3;
  const moves = [...peers, reaction].sort((a, b) => a - b);
  const position = moves.indexOf(reaction);
  const percentile = (position / (moves.length - 1)).toFixed(2);
  const outlook = [
    { name: 'Previous outlook', value: 100 },
    { name: 'Market expectation', value: expected },
    { name: 'New outlook', value: 104 },
  ];

  return (
    <Trace name="A sample quarter" controls={
      <Switch label="Expected sales" options={['$102m', '$110m']} value={scenario} onChange={setScenario} step={1} />
    } steps={[
      {
        name: 'Report', title: 'The company raises its sales outlook',
        detail: 'Management now expects $104 million in annual sales. That’s a $4 million increase from its previous estimate. Both versions of the story start with the same announcement.',
        output: '$100m → $104m\nChange +4%',
      },
      {
        name: 'Compare', title: scenario ? 'Investors had expected even more' : 'Management clears the higher bar',
        detail: scenario
          ? 'The new outlook falls $6 million short of what investors expected. A stronger year than management once promised can still disappoint shareholders.'
          : 'Investors had already allowed for $2 million of extra sales. The company now expects another $2 million beyond that.',
        output: `$104m − $${expected}m\n${scenario ? '−$6m' : '+$2m'} vs. expectations`,
      },
      {
        name: 'Forecast', title: 'Submit an estimate before seeing the move',
        detail: 'A forecast places this report among the quarter’s announcements. A value near one means a relatively strong reaction. In this example the agent leaves room for surprises in either direction.',
        output: scenario ? 'Forecast  0.25' : 'Forecast  0.75',
      },
      {
        name: 'Outcome', title: 'Rank the move after the market responds',
        detail: `Here the stock moves ${scenario ? 'down' : 'up'} 3% after adjusting for the market. Of ten other reactions, ${position} were weaker. In this made-up quarter that puts the stock at ${percentile}.`,
        output: `${position} ÷ 10 = ${percentile}\nRealized percentile`,
      },
    ]}>
      {({ index, select }) => (
        <div className="em-example em-dots">
          <div className="em-outlook">
            <strong>Annual sales · $ millions</strong>
            {outlook.map(({ name, value }, i) => (
              <button type="button" key={name} onClick={() => select(i === 1 ? 1 : 0)} aria-pressed={index === (i === 1 ? 1 : 0)}>
                <span>{name}<b>${value}m</b></span>
                <i><span style={{ left: `${(value - 98) / 14 * 100}%` }} /></i>
              </button>
            ))}
            <div className="em-axis"><span>$98m</span><span>$105m</span><span>$112m</span></div>
          </div>
          <div className="em-outcomes">
            <strong>One-day moves · illustrative</strong>
            <button type="button" className="em-moves" onClick={() => select(3)}
              aria-label={`Compare the example’s ${reaction}% move with ten other stocks. Realized percentile ${percentile}.`}>
              {moves.map(move => (
                <i key={move} data-current={move === reaction}
                  style={{ height: `${Math.abs(move) * 7}%`, bottom: `${50 + Math.min(0, move) * 7}%` }}>
                  {move === reaction && <b style={move < 0 ? { top: '100%' } : { bottom: '100%' }}>{scenario ? '−3%' : '+3%'}</b>}
                </i>
              ))}
            </button>
            <div className="em-axis"><span>Weakest</span><span>Strongest</span></div>
            <div className="em-pair">
              <button type="button" onClick={() => select(2)} aria-pressed={index === 2}>Forecast <b>{scenario ? '0.25' : '0.75'}</b></button>
              <button type="button" onClick={() => select(3)} aria-pressed={index === 3}>Actual <b>{percentile}</b></button>
            </div>
          </div>
        </div>
      )}
    </Trace>
  );
}
