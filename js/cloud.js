const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwsjILoSDulqbTJmnGBqVoca8wIuzqmBPBgT9UR7xi5rIzLW2j_AIDwyYfgvr_TekZt/exec';

// =====================================================
// ТЕСТЫ ОРГАНИЗАТОРА
// =====================================================

// Создание теста
async function saveTestToCloud(testId, config) {
    const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'createTest',
            testId,
            config
        })
    });

    const data = await response.json();

    if (!data.success) {
        throw new Error(data.error || 'Ошибка создания теста');
    }

    return data;
}

// Загрузка конфигурации теста + сессии студента
async function loadTestConfig(testId, studentId) {
    const url = studentId
        ? `${SCRIPT_URL}?testId=${encodeURIComponent(testId)}&studentId=${encodeURIComponent(studentId)}`
        : `${SCRIPT_URL}?testId=${encodeURIComponent(testId)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!data.success) {
        throw new Error(data.error || 'Тест не найден');
    }

    return {
        config: JSON.parse(data.config),
        session: data.session || null
    };
}

// =====================================================
// УЧЕНИКИ
// =====================================================

// Регистрация ученика
async function registerStudent(testId, studentId, name, email) {
    const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'registerStudent',
            testId,
            studentId,
            name,
            email
        })
    });

    const data = await response.json();

    if (!data.success) {
        throw new Error(data.error || 'Ошибка регистрации ученика');
    }

    return data;
}

// Сохранение ответа ученика
async function saveStudentAnswer(testId, studentId, questionIndex, answer, isCorrect) {
    const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'saveAnswer',
            testId,
            studentId,
            questionIndex,
            answer,
            isCorrect
        })
    });

    const data = await response.json();

    if (!data.success) {
        throw new Error(data.error || 'Ошибка сохранения ответа');
    }

    return data;
}

// Сохранение сессии ученика
// sessionData = { tasks: [...], userAnswers: [...], taskAnswered: [...] }
async function saveStudentSession(testId, studentId, sessionData) {
    const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'saveSession',
            testId,
            studentId,
            sessionData
        })
    });

    const data = await response.json();

    if (!data.success) {
        throw new Error(data.error || 'Ошибка сохранения сессии');
    }

    return data;
}

// =====================================================
// АВТОРИЗАЦИЯ ОРГАНИЗАТОРА
// =====================================================

// Проверка логина и пароля организатора
async function checkOrganizer(login, password) {
    const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'checkOrganizer',
            login,
            password
        })
    });

    const data = await response.json();

    if (data.error) {
        console.error('Ошибка checkOrganizer:', data.error);
        throw new Error(data.error);
    }

    return data.success === true;
}

// Отправка кода входа на email организатора
async function sendLoginCode(email) {
    const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'sendLoginCode',
            email
        })
    });

    const data = await response.json();

    if (data.error) {
        console.error('Ошибка sendLoginCode:', data.error);

        return {
            success: false,
            error: data.error
        };
    }

    return data;
}

// Проверка кода входа из email
async function verifyLoginCode(email, code) {
    const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'verifyLoginCode',
            email,
            code
        })
    });

    const data = await response.json();

    if (data.error) {
        console.error('Ошибка verifyLoginCode:', data.error);
        throw new Error(data.error);
    }

    return data.success === true;
}