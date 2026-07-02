import { AngleUnit } from '../types';

interface Token {
  type: 'NUMBER' | 'PLUS' | 'MINUS' | 'MULTIPLY' | 'DIVIDE' | 'MOD' | 'POWER' | 'LPAREN' | 'RPAREN' | 'PI' | 'E' | 'FUNCTION' | 'FACTORIAL' | 'PERCENT' | 'EOF';
  value: string;
}

class Lexer {
  private input: string;
  private pos: number = 0;

  constructor(input: string) {
    // Normalize input
    this.input = input
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .trim();
  }

  private peek(): string {
    return this.pos < this.input.length ? this.input[this.pos] : '';
  }

  private next(): string {
    return this.pos < this.input.length ? this.input[this.pos++] : '';
  }

  public tokenize(): Token[] {
    const tokens: Token[] = [];

    while (this.pos < this.input.length) {
      const char = this.peek();

      if (/\s/.test(char)) {
        this.next();
        continue;
      }

      if (/[0-9.]/.test(char)) {
        let numStr = '';
        while (/[0-9.]/.test(this.peek())) {
          numStr += this.next();
        }
        tokens.push({ type: 'NUMBER', value: numStr });
        continue;
      }

      if (char === '+') {
        tokens.push({ type: 'PLUS', value: this.next() });
        continue;
      }

      if (char === '-') {
        tokens.push({ type: 'MINUS', value: this.next() });
        continue;
      }

      if (char === '*') {
        tokens.push({ type: 'MULTIPLY', value: this.next() });
        continue;
      }

      if (char === '/') {
        tokens.push({ type: 'DIVIDE', value: this.next() });
        continue;
      }

      if (char === '%') {
        tokens.push({ type: 'PERCENT', value: this.next() });
        continue;
      }

      if (char === '^') {
        tokens.push({ type: 'POWER', value: this.next() });
        continue;
      }

      if (char === '(') {
        tokens.push({ type: 'LPAREN', value: this.next() });
        continue;
      }

      if (char === ')') {
        tokens.push({ type: 'RPAREN', value: this.next() });
        continue;
      }

      if (char === '!') {
        tokens.push({ type: 'FACTORIAL', value: this.next() });
        continue;
      }

      // Check alphabetic (functions and constants)
      if (/[a-zA-Zπ]/.test(char)) {
        let word = '';
        while (/[a-zA-Zπ]/.test(this.peek())) {
          word += this.next();
        }

        const lowerWord = word.toLowerCase();
        if (lowerWord === 'pi' || word === 'π') {
          tokens.push({ type: 'PI', value: 'π' });
        } else if (lowerWord === 'e') {
          tokens.push({ type: 'E', value: 'e' });
        } else if (lowerWord === 'mod') {
          tokens.push({ type: 'MOD', value: 'mod' });
        } else if ([
          'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
          'log', 'ln', 'sqrt', 'cbrt', 'abs', 'exp'
        ].includes(lowerWord)) {
          tokens.push({ type: 'FUNCTION', value: lowerWord });
        } else {
          throw new Error(`Unknown identifier: "${word}"`);
        }
        continue;
      }

      throw new Error(`Unexpected character: "${char}"`);
    }

    tokens.push({ type: 'EOF', value: '' });
    return tokens;
  }
}

class Parser {
  private tokens: Token[];
  private currentIdx: number = 0;
  private angleUnit: AngleUnit;

  constructor(tokens: Token[], angleUnit: AngleUnit) {
    this.tokens = tokens;
    this.angleUnit = angleUnit;
  }

  private peek(): Token {
    return this.tokens[this.currentIdx];
  }

  private next(): Token {
    return this.tokens[this.currentIdx++];
  }

  private match(type: string): boolean {
    if (this.peek().type === type) {
      this.next();
      return true;
    }
    return false;
  }

  public parse(): number {
    const result = this.parseExpression();
    if (this.peek().type !== 'EOF') {
      throw new Error('Unexpected token after valid expression');
    }
    return result;
  }

  // Expression: Term ((PLUS | MINUS) Term)*
  private parseExpression(): number {
    let result = this.parseTerm();

    while (true) {
      if (this.peek().type === 'PLUS') {
        this.next();
        result += this.parseTerm();
      } else if (this.peek().type === 'MINUS') {
        this.next();
        result -= this.parseTerm();
      } else {
        break;
      }
    }

    return result;
  }

  // Term: Power ((MULTIPLY | DIVIDE | MOD) Power)*
  private parseTerm(): number {
    let result = this.parsePower();

    while (true) {
      if (this.peek().type === 'MULTIPLY') {
        this.next();
        result *= this.parsePower();
      } else if (this.peek().type === 'DIVIDE') {
        this.next();
        const divisor = this.parsePower();
        if (divisor === 0) {
          throw new Error('Cannot divide by zero');
        }
        result /= divisor;
      } else if (this.peek().type === 'MOD') {
        this.next();
        const divisor = this.parsePower();
        if (divisor === 0) {
          throw new Error('Modulo by zero');
        }
        result = result % divisor;
      } else {
        break;
      }
    }

    return result;
  }

  // Power: Factorial (POWER Factorial)*
  private parsePower(): number {
    let result = this.parseFactorial();

    while (this.peek().type === 'POWER') {
      this.next();
      // Power is right-associative in math, but standard calculator is often left-to-right or standard power. Let's do standard base^exponent.
      const exponent = this.parseFactorial();
      result = Math.pow(result, exponent);
    }

    return result;
  }

  // Factorial: Primary (FACTORIAL | PERCENT)*
  private parseFactorial(): number {
    let result = this.parsePrimary();

    while (true) {
      if (this.peek().type === 'FACTORIAL') {
        this.next();
        result = this.calculateFactorial(result);
      } else if (this.peek().type === 'PERCENT') {
        this.next();
        result = result / 100;
      } else {
        break;
      }
    }

    return result;
  }

  private calculateFactorial(n: number): number {
    if (n < 0) throw new Error('Factorial of negative number');
    if (!Number.isInteger(n)) throw new Error('Factorial of decimal number');
    if (n > 170) return Infinity; // Avoid browser crash/overflow, JS limit is ~170 for Factorial
    let val = 1;
    for (let i = 2; i <= n; i++) {
      val *= i;
    }
    return val;
  }

  // Primary: NUMBER | PI | E | LPAREN Expression RPAREN | FUNCTION LPAREN Expression RPAREN | MINUS Primary | PLUS Primary
  private parsePrimary(): number {
    const token = this.peek();

    if (token.type === 'PLUS') {
      this.next();
      return this.parsePrimary();
    }

    if (token.type === 'MINUS') {
      this.next();
      return -this.parsePrimary();
    }

    if (token.type === 'NUMBER') {
      this.next();
      const val = parseFloat(token.value);
      if (isNaN(val)) {
        throw new Error(`Invalid number: "${token.value}"`);
      }
      return val;
    }

    if (token.type === 'PI') {
      this.next();
      return Math.PI;
    }

    if (token.type === 'E') {
      this.next();
      return Math.E;
    }

    if (token.type === 'LPAREN') {
      this.next();
      const val = this.parseExpression();
      if (this.peek().type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis');
      }
      this.next();
      return val;
    }

    if (token.type === 'FUNCTION') {
      const funcName = this.next().value;
      
      // We accept both sin(x) and sin x for simple usage. But parentheses is safer and cleaner.
      // Let's require parenthesis, or if not present, evaluate the immediate primary.
      const hasLparen = this.peek().type === 'LPAREN';
      let argVal: number;

      if (hasLparen) {
        this.next(); // Consume '('
        argVal = this.parseExpression();
        if (this.peek().type !== 'RPAREN') {
          throw new Error(`Missing closing parenthesis in ${funcName}`);
        }
        this.next(); // Consume ')'
      } else {
        // Fallback to evaluating the next primary (e.g. sin 30)
        argVal = this.parsePrimary();
      }

      return this.evaluateFunction(funcName, argVal);
    }

    throw new Error(`Unexpected token: "${token.value || token.type}"`);
  }

  private evaluateFunction(name: string, val: number): number {
    const toRad = (v: number) => this.angleUnit === 'deg' ? (v * Math.PI) / 180 : v;
    const toAngle = (v: number) => this.angleUnit === 'deg' ? (v * 180) / Math.PI : v;

    switch (name) {
      case 'sin':
        // Clean up small values near 0 to prevent e.g. sin(180) = 1.22e-16
        const sinVal = Math.sin(toRad(val));
        return Math.abs(sinVal) < 1e-15 ? 0 : sinVal;
      case 'cos':
        const cosVal = Math.cos(toRad(val));
        return Math.abs(cosVal) < 1e-15 ? 0 : cosVal;
      case 'tan':
        const tanVal = Math.tan(toRad(val));
        // Check for tan asymptotes (e.g. cos = 0)
        const checkCos = Math.cos(toRad(val));
        if (Math.abs(checkCos) < 1e-15) {
          throw new Error('Undefined (tangent asymptote)');
        }
        return Math.abs(tanVal) < 1e-15 ? 0 : tanVal;
      case 'asin':
        if (val < -1 || val > 1) {
          throw new Error('Invalid input for arcsin');
        }
        return toAngle(Math.asin(val));
      case 'acos':
        if (val < -1 || val > 1) {
          throw new Error('Invalid input for arccos');
        }
        return toAngle(Math.acos(val));
      case 'atan':
        return toAngle(Math.atan(val));
      case 'log':
        if (val <= 0) {
          throw new Error('Logarithm of non-positive number');
        }
        return Math.log10(val);
      case 'ln':
        if (val <= 0) {
          throw new Error('Logarithm of non-positive number');
        }
        return Math.log(val);
      case 'sqrt':
        if (val < 0) {
          throw new Error('Square root of negative number');
        }
        return Math.sqrt(val);
      case 'cbrt':
        return Math.cbrt(val);
      case 'abs':
        return Math.abs(val);
      case 'exp':
        return Math.exp(val);
      default:
        throw new Error(`Unknown function: "${name}"`);
    }
  }
}

/**
 * Safely parses and evaluates an expression string
 */
export function evaluateExpression(expression: string, angleUnit: AngleUnit = 'deg'): number {
  if (!expression || expression.trim() === '') {
    throw new Error('Empty expression');
  }

  try {
    // Basic syntax balancing check for unmatched parenthesis automatically (autoclose them)
    let openCount = 0;
    let closedCount = 0;
    for (let i = 0; i < expression.length; i++) {
      if (expression[i] === '(') openCount++;
      if (expression[i] === ')') closedCount++;
    }
    
    let sanitized = expression;
    while (openCount > closedCount) {
      sanitized += ')';
      closedCount++;
    }

    const lexer = new Lexer(sanitized);
    const tokens = lexer.tokenize();
    const parser = new Parser(tokens, angleUnit);
    const result = parser.parse();

    if (isNaN(result)) {
      throw new Error('Invalid calculation');
    }

    return result;
  } catch (err: any) {
    throw err;
  }
}

/**
 * Formats a number for premium display output with thousands separation,
 * smart precision controls, and handles scientific limits elegantly.
 */
export function formatResult(value: number, precision: number | 'auto' = 'auto'): string {
  if (value === Infinity) return 'Infinity';
  if (value === -Infinity) return '-Infinity';
  if (isNaN(value)) return 'Error';

  // Handle scientific notation for extremely large or small numbers
  const absValue = Math.abs(value);
  if (value !== 0 && (absValue >= 1e15 || absValue < 1e-9)) {
    return value.toExponential(6);
  }

  // Adjust precision to eliminate floating point binary rounding issues (e.g., 0.1 + 0.2)
  if (precision === 'auto') {
    // Convert to string to see decimal places
    const strVal = value.toString();
    const parts = strVal.split('.');
    
    if (parts.length > 1) {
      // If there are decimal places, truncate trailing zeroes, but keep a maximum of 10 digits
      const maxDecimals = Math.max(0, 10 - parts[0].length);
      const fixedStr = value.toFixed(maxDecimals);
      const trimmedVal = parseFloat(fixedStr);
      
      // Use standard formatting
      return formatWithCommas(trimmedVal);
    }
    return formatWithCommas(value);
  } else {
    // Fixed precision requested
    const rounded = parseFloat(value.toFixed(precision));
    return formatWithCommas(rounded, precision);
  }
}

function formatWithCommas(val: number, exactDecimals?: number): string {
  const parts = val.toString().split('.');
  
  // Format integer part with thousands separator
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  
  if (exactDecimals !== undefined) {
    if (exactDecimals === 0) {
      return integerPart;
    }
    // Force exact number of decimals (padded with zeros if needed)
    const formattedFixed = val.toFixed(exactDecimals);
    const decPart = formattedFixed.split('.')[1] || '';
    return `${integerPart}.${decPart}`;
  }
  
  // Auto mode just outputs decimals if they exist
  return parts.length > 1 ? `${integerPart}.${parts[1]}` : integerPart;
}
