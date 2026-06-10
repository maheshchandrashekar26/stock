/**
 * ProfitPulse AI - Algorithm Optimization Module
 * Contains Brute Force, Greedy, Dynamic Programming, and Sliding Window.
 */

window.StockAlgorithms = {
    /**
     * 1. BRUTE FORCE ALGORITHM
     * Evaluates every possible buy and sell combination (j > i)
     * Time Complexity: O(n²)
     * Space Complexity: O(1)
     */
    bruteForce: function(prices) {
        const start = performance.now();
        let maxProfit = 0;
        let buyDay = -1;
        let sellDay = -1;
        const n = prices.length;
        
        // Loop through all days to find buy day
        for (let i = 0; i < n; i++) {
            // Loop through all future days to find sell day
            for (let j = i + 1; j < n; j++) {
                const profit = prices[j] - prices[i];
                if (profit > maxProfit) {
                    maxProfit = profit;
                    buyDay = i;
                    sellDay = j;
                }
            }
        }
        
        const end = performance.now();
        // Return results along with metrics
        return {
            name: "Brute Force",
            profit: maxProfit,
            buyDay: buyDay,
            sellDay: sellDay,
            executionTimeUs: Math.round((end - start) * 1000), // convert to microseconds
            timeComplexity: "O(n²)",
            spaceComplexity: "O(1)",
            description: "Evaluates every possible buy/sell day combination to find the optimal single transaction.",
            steps: n * (n - 1) / 2
        };
    },

    /**
     * 2. GREEDY ALGORITHM
     * Selects locally optimal transactions (multiple transactions allowed).
     * Buys whenever price is lower than the next day's price to gain instant profit.
     * Time Complexity: O(n)
     * Space Complexity: O(1)
     */
    greedy: function(prices) {
        const start = performance.now();
        let totalProfit = 0;
        const transactions = [];
        const n = prices.length;
        let steps = 0;

        for (let i = 0; i < n - 1; i++) {
            steps++;
            if (prices[i + 1] > prices[i]) {
                const profit = prices[i + 1] - prices[i];
                totalProfit += profit;
                transactions.push({
                    buyDay: i,
                    sellDay: i + 1,
                    profit: profit
                });
            }
        }

        const end = performance.now();
        return {
            name: "Greedy (Multi-Transaction)",
            profit: totalProfit,
            transactions: transactions,
            executionTimeUs: Math.round((end - start) * 1000),
            timeComplexity: "O(n)",
            spaceComplexity: "O(1)",
            description: "Captures profit from every upward price movement, executing multiple short-term trades.",
            steps: steps
        };
    },

    /**
     * 3. DYNAMIC PROGRAMMING
     * Eliminates redundant calculations by storing intermediate results.
     * Keeps track of the minimum price seen so far in an array (O(n) space).
     * Solves globally optimal single-transaction profit.
     * Time Complexity: O(n)
     * Space Complexity: O(n)
     */
    dynamicProgramming: function(prices) {
        const start = performance.now();
        const n = prices.length;
        if (n < 2) {
            const end = performance.now();
            return {
                name: "Dynamic Programming",
                profit: 0,
                buyDay: -1,
                sellDay: -1,
                dpTable: [],
                executionTimeUs: Math.round((end - start) * 1000),
                timeComplexity: "O(n)",
                spaceComplexity: "O(n)",
                description: "Solves global optimal single transaction using memoized tables to store prefix minimum prices.",
                steps: 0
            };
        }

        // DP state arrays to explicitly demonstrate O(n) space complexity
        const minPricesSoFar = new Array(n);
        const dp = new Array(n); // dp[i] represents the maximum profit if selling on day i
        
        minPricesSoFar[0] = prices[0];
        dp[0] = 0;
        
        let maxProfit = 0;
        let buyDay = 0;
        let sellDay = 0;
        let currentMinDay = 0;
        let steps = 0;

        for (let i = 1; i < n; i++) {
            steps++;
            // Store intermediate prefix minimum price
            if (prices[i] < prices[currentMinDay]) {
                currentMinDay = i;
            }
            minPricesSoFar[i] = prices[currentMinDay];
            
            // DP calculation: Profit of selling on day i
            dp[i] = prices[i] - minPricesSoFar[i];
            
            // Check for global optimum
            if (dp[i] > maxProfit) {
                maxProfit = dp[i];
                // Find where the min price occurred for this sell day
                // To trace the buy day:
                buyDay = prices.slice(0, i).indexOf(minPricesSoFar[i]);
                sellDay = i;
            }
        }

        const end = performance.now();
        return {
            name: "Dynamic Programming",
            profit: maxProfit,
            buyDay: buyDay,
            sellDay: sellDay,
            // Expose a slice of the DP tables for visual demonstration in UI
            dpTable: dp,
            minPricesTable: minPricesSoFar,
            executionTimeUs: Math.round((end - start) * 1000),
            timeComplexity: "O(n)",
            spaceComplexity: "O(n)",
            description: "Memoizes prefix minimum prices to compute globally optimal profit in a single pass.",
            steps: steps
        };
    },

    /**
     * 4. SLIDING WINDOW OPTIMIZATION
     * Analyzes short-term market trends and price momentum over a window size k.
     * Computes Simple Moving Average (SMA) and finds local window peaks to identify trend changes.
     * Time Complexity: O(n)
     * Space Complexity: O(1)
     */
    slidingWindow: function(prices, windowSize = 5) {
        const start = performance.now();
        const n = prices.length;
        const sma = [];
        const trends = []; // Uptrend, Downtrend, Stable
        let buyPoints = [];
        let sellPoints = [];
        let steps = 0;
        
        // Edge cases
        if (n < windowSize || windowSize <= 1) {
            const end = performance.now();
            return {
                name: "Sliding Window",
                profit: 0,
                sma: new Array(n).fill(prices[0]),
                trends: new Array(n).fill("Stable"),
                buyPoints: [],
                sellPoints: [],
                executionTimeUs: Math.round((end - start) * 1000),
                timeComplexity: "O(n)",
                spaceComplexity: "O(1)",
                description: "Applies a sliding window to compute moving averages and identify trend reversals.",
                steps: 0
            };
        }

        // Initialize sum for the first window
        let windowSum = 0;
        for (let i = 0; i < windowSize; i++) {
            windowSum += prices[i];
            sma.push(null); // SMA not defined for first windowSize - 1 elements
            trends.push("Stable");
            steps++;
        }
        
        // Calculate SMA for the first window
        sma[windowSize - 1] = windowSum / windowSize;
        trends[windowSize - 1] = "Stable";

        // Slide the window across the price history
        for (let i = windowSize; i < n; i++) {
            steps++;
            // Slide: subtract outgoing, add incoming price
            windowSum = windowSum - prices[i - windowSize] + prices[i];
            const currentSma = windowSum / windowSize;
            sma.push(currentSma);
            
            // Detect trend momentum: compare current price/SMA to previous window average
            const prevSma = sma[i - 1];
            const change = ((currentSma - prevSma) / prevSma) * 100;
            
            let trend = "Stable";
            if (change > 0.5) {
                trend = "Uptrend";
            } else if (change < -0.5) {
                trend = "Downtrend";
            }
            trends.push(trend);

            // Buy/Sell signal based on SMA crossovers (Golden Cross / Death Cross style simplified for short term)
            // If price crosses above SMA, buy signal. If price crosses below SMA, sell signal.
            const prevPrice = prices[i - 1];
            const currentPrice = prices[i];
            
            if (prevPrice <= prevSma && currentPrice > currentSma) {
                buyPoints.push(i);
            } else if (prevPrice >= prevSma && currentPrice < currentSma) {
                sellPoints.push(i);
            }
        }

        // Fill trailing nulls for visual graphs
        for (let i = 0; i < windowSize - 1; i++) {
            sma[i] = prices[i]; // fallback
        }

        // Calculate a mock portfolio profit executing these signals
        let profit = 0;
        let position = null; // null or price bought at
        let transactions = 0;

        for (let i = 0; i < n; i++) {
            if (buyPoints.includes(i) && position === null) {
                position = prices[i];
            } else if (sellPoints.includes(i) && position !== null) {
                profit += prices[i] - position;
                position = null;
                transactions++;
            }
        }
        // Force sell position at the end to finalize profit
        if (position !== null) {
            profit += prices[n - 1] - position;
            transactions++;
        }

        const end = performance.now();
        return {
            name: "Sliding Window Trend",
            profit: parseFloat(profit.toFixed(2)),
            transactionsCount: transactions,
            sma: sma,
            trends: trends,
            buyPoints: buyPoints,
            sellPoints: sellPoints,
            executionTimeUs: Math.round((end - start) * 1000),
            timeComplexity: "O(n)",
            spaceComplexity: "O(1)",
            description: `Calculates a ${windowSize}-day Simple Moving Average (SMA) to trigger buy/sell entries on crossover points.`,
            steps: steps
        };
    }
};
