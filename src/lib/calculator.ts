// Recursive-descent parser for + - * / % ^ and parentheses.
// Each precedence level is its own function, and each calls the next:
// sum -> product -> unary -> power -> primary.

export function evaluate(expression: string): number {
  const tokens = tokenize(expression);
  let cursor = 0;

  const peek = () => tokens[cursor];
  const take = () => tokens[cursor++];

  function finite(value: number): number {
    if (!Number.isFinite(value)) {
      throw new Error("The calculation must yield a finite number.");
    }
    return value;
  }

  function sum(): number {
    let value = product();
    while (peek() === "+" || peek() === "-") {
      const operator = take();
      const right = product();
      value = finite(operator === "+" ? value + right : value - right);
    }
    return value;
  }

  function product(): number {
    let value = unary();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const operator = take();
      const right = unary();
      if (operator === "*") {
        value = finite(value * right);
      } else if (operator === "/") {
        value = finite(value / right);
      } else {
        value = finite(value % right);
      }
    }
    return value;
  }

  function unary(): number {
    if (peek() === "-") {
      take();
      return finite(-unary());
    }
    if (peek() === "+") {
      take();
      return unary();
    }
    return power();
  }

  function power(): number {
    const base = primary();
    if (peek() !== "^") {
      return base;
    }
    take();
    return finite(base ** unary());
  }

  function primary(): number {
    if (peek() === "(") {
      take();
      const value = sum();
      if (take() !== ")") {
        throw new Error("Expected a closing parenthesis.");
      }
      return value;
    }

    const token = take();
    if (!token || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      throw new Error("Expected a number or parenthesized expression.");
    }
    return finite(Number(token));
  }

  const result = sum();
  if (cursor !== tokens.length) {
    throw new Error(`Unexpected token "${peek()}".`);
  }
  return result;
}

function tokenize(expression: string): string[] {
  const tokens: string[] = [];
  const pattern = /\s+|(?:\d+(?:\.\d*)?|\.\d+)|[+\-*/%^()]/y;
  let index = 0;

  while (index < expression.length) {
    pattern.lastIndex = index;
    const match = pattern.exec(expression);
    if (!match) {
      throw new Error(`Cannot parse expression at position ${index + 1}.`);
    }
    if (match[0].trim()) {
      tokens.push(match[0]);
    }
    index = pattern.lastIndex;
  }

  if (tokens.length === 0) {
    throw new Error("Expression is empty.");
  }
  return tokens;
}
