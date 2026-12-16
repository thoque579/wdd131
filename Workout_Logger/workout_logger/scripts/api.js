const API_URL = "https://workout-tracker-api-y75x.onrender.com";

async function request(path) {
    const response = await fetch(`${API_URL}${path}`);
    return response.json();
}
