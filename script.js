class Calculator {
    constructor(previousEl, currentEl) {
        this.previousEl = previousEl;
        this.currentEl = currentEl;
        this.clear();
    }

    clear() {
        this.current = '0';
        this.previous = '';
        this.operation = null;
    }

    delete() {
        if (this.current.length === 1) {
            this.current = '0';
        } else {
            this.current = this.current.slice(0, -1);
        }
    }

    appendNumber(num) {
        if (num === '.' && this.current.includes('.')) return;
        if (this.current === '0' && num !== '.') {
            this.current = num;
        } else {
            this.current = this.current + num;
        }
    }

    chooseOperation(op) {
        if (this.current === '') return;
        if (this.previous !== '') {
            this.compute();
        }
        this.operation = op;
        this.previous = this.current;
        this.current = '';
    }

    compute() {
        let result;
        const prev = parseFloat(this.previous);
        const curr = parseFloat(this.current);
        if (isNaN(prev) || isNaN(curr)) return;

        switch (this.operation) {
            case 'add': result = prev + curr; break;
            case 'subtract': result = prev - curr; break;
            case 'multiply': result = prev * curr; break;
            case 'divide':
                if (curr === 0) {
                    this.current = 'خطأ';
                    this.previous = '';
                    this.operation = null;
                    return;
                }
                result = prev / curr;
                break;
            default: return;
        }

        this.current = this.formatResult(result);
        this.operation = null;
        this.previous = '';
    }

    percent() {
        const value = parseFloat(this.current);
        if (!isNaN(value)) {
            this.current = this.formatResult(value / 100);
        }
    }

    formatResult(num) {
        if (Number.isInteger(num)) return num.toString();
        return parseFloat(num.toFixed(10)).toString();
    }

    getOperationSymbol() {
        const symbols = {
            add: '+',
            subtract: '−',
            multiply: '×',
            divide: '÷'
        };
        return symbols[this.operation] || '';
    }

    updateDisplay() {
        this.currentEl.textContent = this.current || '0';
        if (this.operation != null) {
            this.previousEl.textContent = `${this.previous} ${this.getOperationSymbol()}`;
        } else {
            this.previousEl.textContent = '';
        }
    }
}

const previousEl = document.getElementById('previous');
const currentEl = document.getElementById('current');
const calc = new Calculator(previousEl, currentEl);

document.querySelectorAll('.btn').forEach(button => {
    button.addEventListener('click', () => {
        const num = button.dataset.num;
        const action = button.dataset.action;

        if (num !== undefined) {
            calc.appendNumber(num);
        } else if (action === 'clear') {
            calc.clear();
        } else if (action === 'delete') {
            calc.delete();
        } else if (action === 'percent') {
            calc.percent();
        } else if (action === 'equals') {
            calc.compute();
        } else if (action) {
            calc.chooseOperation(action);
        }

        calc.updateDisplay();
    });
});

document.addEventListener('keydown', (e) => {
    const key = e.key;
    if (/[0-9.]/.test(key)) {
        calc.appendNumber(key);
    } else if (key === '+') {
        calc.chooseOperation('add');
    } else if (key === '-') {
        calc.chooseOperation('subtract');
    } else if (key === '*') {
        calc.chooseOperation('multiply');
    } else if (key === '/') {
        e.preventDefault();
        calc.chooseOperation('divide');
    } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        calc.compute();
    } else if (key === 'Backspace') {
        calc.delete();
    } else if (key === 'Escape') {
        calc.clear();
    } else if (key === '%') {
        calc.percent();
    }
    calc.updateDisplay();
});

calc.updateDisplay();
