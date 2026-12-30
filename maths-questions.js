// Maths Quiz questions (addition, subtraction, multiplication, and division up to 12 × 12 = 144).
// Numbered sequentially for easy editing and automatically randomized each game.
window.MATHS_QUIZ_DATA = {
  id: "maths",
  badge: "🧮 Maths Quiz",
  title: "Maths Quiz",
  description: "Practice addition, subtraction, multiplication, and division up to 12 × 12!",
  questions: [
    // --- Addition (1–15) ---
    // 1
    {
      question: "What is 7 + 8?",
      options: ["15", "14", "16", "13"],
      answerIndex: 0,
      explanation: "7 + 8 = 15."
    },
    // 2
    {
      question: "What is 9 + 5?",
      options: ["13", "14", "15", "16"],
      answerIndex: 1,
      explanation: "9 + 5 = 14."
    },
    // 3
    {
      question: "What is 12 + 11?",
      options: ["21", "22", "23", "24"],
      answerIndex: 2,
      explanation: "12 + 11 = 23."
    },
    // 4
    {
      question: "What is 15 + 14?",
      options: ["27", "28", "30", "29"],
      answerIndex: 3,
      explanation: "15 + 14 = 29."
    },
    // 5
    {
      question: "What is 18 + 16?",
      options: ["34", "32", "36", "35"],
      answerIndex: 0,
      explanation: "18 + 16 = 34."
    },
    // 6
    {
      question: "What is 24 + 19?",
      options: ["41", "43", "42", "44"],
      answerIndex: 1,
      explanation: "24 + 19 = 43."
    },
    // 7
    {
      question: "What is 27 + 25?",
      options: ["50", "51", "52", "54"],
      answerIndex: 2,
      explanation: "27 + 25 = 52."
    },
    // 8
    {
      question: "What is 36 + 28?",
      options: ["62", "66", "63", "64"],
      answerIndex: 3,
      explanation: "36 + 28 = 64."
    },
    // 9
    {
      question: "What is 45 + 37?",
      options: ["82", "81", "83", "72"],
      answerIndex: 0,
      explanation: "45 + 37 = 82."
    },
    // 10
    {
      question: "What is 58 + 34?",
      options: ["82", "92", "94", "90"],
      answerIndex: 1,
      explanation: "58 + 34 = 92."
    },
    // 11
    {
      question: "What is 64 + 45?",
      options: ["99", "108", "109", "110"],
      answerIndex: 2,
      explanation: "64 + 45 = 109."
    },
    // 12
    {
      question: "What is 75 + 48?",
      options: ["113", "121", "125", "123"],
      answerIndex: 3,
      explanation: "75 + 48 = 123."
    },
    // 13
    {
      question: "What is 86 + 39?",
      options: ["125", "124", "115", "126"],
      answerIndex: 0,
      explanation: "86 + 39 = 125."
    },
    // 14
    {
      question: "What is 92 + 44?",
      options: ["134", "136", "138", "126"],
      answerIndex: 1,
      explanation: "92 + 44 = 136."
    },
    // 15
    {
      question: "What is 72 + 72?",
      options: ["140", "142", "144", "146"],
      answerIndex: 2,
      explanation: "72 + 72 = 144."
    },

    // --- Subtraction (16–30) ---
    // 16
    {
      question: "What is 15 - 7?",
      options: ["6", "7", "9", "8"],
      answerIndex: 3,
      explanation: "15 - 7 = 8."
    },
    // 17
    {
      question: "What is 20 - 9?",
      options: ["11", "12", "10", "9"],
      answerIndex: 0,
      explanation: "20 - 9 = 11."
    },
    // 18
    {
      question: "What is 26 - 13?",
      options: ["12", "13", "14", "15"],
      answerIndex: 1,
      explanation: "26 - 13 = 13."
    },
    // 19
    {
      question: "What is 34 - 16?",
      options: ["16", "17", "18", "20"],
      answerIndex: 2,
      explanation: "34 - 16 = 18."
    },
    // 20
    {
      question: "What is 45 - 19?",
      options: ["24", "25", "27", "26"],
      answerIndex: 3,
      explanation: "45 - 19 = 26."
    },
    // 21
    {
      question: "What is 52 - 24?",
      options: ["28", "26", "30", "29"],
      answerIndex: 0,
      explanation: "52 - 24 = 28."
    },
    // 22
    {
      question: "What is 63 - 27?",
      options: ["34", "36", "38", "35"],
      answerIndex: 1,
      explanation: "63 - 27 = 36."
    },
    // 23
    {
      question: "What is 75 - 38?",
      options: ["35", "36", "37", "39"],
      answerIndex: 2,
      explanation: "75 - 38 = 37."
    },
    // 24
    {
      question: "What is 84 - 29?",
      options: ["53", "54", "56", "55"],
      answerIndex: 3,
      explanation: "84 - 29 = 55."
    },
    // 25
    {
      question: "What is 96 - 48?",
      options: ["48", "46", "49", "52"],
      answerIndex: 0,
      explanation: "96 - 48 = 48."
    },
    // 26
    {
      question: "What is 100 - 37?",
      options: ["67", "63", "73", "62"],
      answerIndex: 1,
      explanation: "100 - 37 = 63."
    },
    // 27
    {
      question: "What is 112 - 45?",
      options: ["65", "66", "67", "77"],
      answerIndex: 2,
      explanation: "112 - 45 = 67."
    },
    // 28
    {
      question: "What is 120 - 36?",
      options: ["82", "86", "94", "84"],
      answerIndex: 3,
      explanation: "120 - 36 = 84."
    },
    // 29
    {
      question: "What is 135 - 58?",
      options: ["77", "75", "79", "87"],
      answerIndex: 0,
      explanation: "135 - 58 = 77."
    },
    // 30
    {
      question: "What is 144 - 56?",
      options: ["86", "88", "92", "98"],
      answerIndex: 1,
      explanation: "144 - 56 = 88."
    },

    // --- Multiplication (31–45) ---
    // 31
    {
      question: "What is 3 × 4?",
      options: ["9", "14", "12", "16"],
      answerIndex: 2,
      explanation: "3 × 4 = 12."
    },
    // 32
    {
      question: "What is 4 × 6?",
      options: ["20", "22", "28", "24"],
      answerIndex: 3,
      explanation: "4 × 6 = 24."
    },
    // 33
    {
      question: "What is 5 × 7?",
      options: ["35", "30", "40", "32"],
      answerIndex: 0,
      explanation: "5 × 7 = 35."
    },
    // 34
    {
      question: "What is 6 × 6?",
      options: ["30", "36", "42", "32"],
      answerIndex: 1,
      explanation: "6 × 6 = 36."
    },
    // 35
    {
      question: "What is 6 × 8?",
      options: ["42", "46", "48", "54"],
      answerIndex: 2,
      explanation: "6 × 8 = 48."
    },
    // 36
    {
      question: "What is 7 × 7?",
      options: ["42", "48", "56", "49"],
      answerIndex: 3,
      explanation: "7 × 7 = 49."
    },
    // 37
    {
      question: "What is 7 × 8?",
      options: ["56", "54", "63", "48"],
      answerIndex: 0,
      explanation: "7 × 8 = 56."
    },
    // 38
    {
      question: "What is 8 × 9?",
      options: ["64", "72", "81", "74"],
      answerIndex: 1,
      explanation: "8 × 9 = 72."
    },
    // 39
    {
      question: "What is 9 × 9?",
      options: ["72", "79", "81", "90"],
      answerIndex: 2,
      explanation: "9 × 9 = 81."
    },
    // 40
    {
      question: "What is 9 × 11?",
      options: ["88", "96", "108", "99"],
      answerIndex: 3,
      explanation: "9 × 11 = 99."
    },
    // 41
    {
      question: "What is 10 × 12?",
      options: ["120", "110", "122", "130"],
      answerIndex: 0,
      explanation: "10 × 12 = 120."
    },
    // 42
    {
      question: "What is 11 × 11?",
      options: ["111", "121", "122", "132"],
      answerIndex: 1,
      explanation: "11 × 11 = 121."
    },
    // 43
    {
      question: "What is 11 × 12?",
      options: ["121", "124", "132", "144"],
      answerIndex: 2,
      explanation: "11 × 12 = 132."
    },
    // 44
    {
      question: "What is 8 × 12?",
      options: ["84", "88", "104", "96"],
      answerIndex: 3,
      explanation: "8 × 12 = 96."
    },
    // 45
    {
      question: "What is 12 × 12?",
      options: ["144", "124", "132", "148"],
      answerIndex: 0,
      explanation: "12 × 12 = 144."
    },

    // --- Division (46–60) ---
    // 46
    {
      question: "What is 12 ÷ 3?",
      options: ["3", "4", "5", "6"],
      answerIndex: 1,
      explanation: "12 ÷ 3 = 4."
    },
    // 47
    {
      question: "What is 24 ÷ 4?",
      options: ["4", "5", "6", "8"],
      answerIndex: 2,
      explanation: "24 ÷ 4 = 6."
    },
    // 48
    {
      question: "What is 35 ÷ 5?",
      options: ["5", "6", "8", "7"],
      answerIndex: 3,
      explanation: "35 ÷ 5 = 7."
    },
    // 49
    {
      question: "What is 42 ÷ 6?",
      options: ["7", "6", "8", "9"],
      answerIndex: 0,
      explanation: "42 ÷ 6 = 7."
    },
    // 50
    {
      question: "What is 48 ÷ 8?",
      options: ["5", "6", "7", "8"],
      answerIndex: 1,
      explanation: "48 ÷ 8 = 6."
    },
    // 51
    {
      question: "What is 54 ÷ 9?",
      options: ["4", "5", "6", "7"],
      answerIndex: 2,
      explanation: "54 ÷ 9 = 6."
    },
    // 52
    {
      question: "What is 63 ÷ 7?",
      options: ["7", "8", "10", "9"],
      answerIndex: 3,
      explanation: "63 ÷ 7 = 9."
    },
    // 53
    {
      question: "What is 72 ÷ 8?",
      options: ["9", "8", "7", "10"],
      answerIndex: 0,
      explanation: "72 ÷ 8 = 9."
    },
    // 54
    {
      question: "What is 81 ÷ 9?",
      options: ["8", "9", "10", "7"],
      answerIndex: 1,
      explanation: "81 ÷ 9 = 9."
    },
    // 55
    {
      question: "What is 84 ÷ 12?",
      options: ["6", "8", "7", "9"],
      answerIndex: 2,
      explanation: "84 ÷ 12 = 7."
    },
    // 56
    {
      question: "What is 96 ÷ 8?",
      options: ["10", "11", "14", "12"],
      answerIndex: 3,
      explanation: "96 ÷ 8 = 12."
    },
    // 57
    {
      question: "What is 108 ÷ 9?",
      options: ["12", "11", "10", "13"],
      answerIndex: 0,
      explanation: "108 ÷ 9 = 12."
    },
    // 58
    {
      question: "What is 121 ÷ 11?",
      options: ["10", "11", "12", "13"],
      answerIndex: 1,
      explanation: "121 ÷ 11 = 11."
    },
    // 59
    {
      question: "What is 132 ÷ 12?",
      options: ["9", "10", "11", "12"],
      answerIndex: 2,
      explanation: "132 ÷ 12 = 11."
    },
    // 60
    {
      question: "What is 144 ÷ 12?",
      options: ["10", "11", "14", "12"],
      answerIndex: 3,
      explanation: "144 ÷ 12 = 12."
    }
  ]
};
