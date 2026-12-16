const API_URL = "https://workout-tracker-api-y75x.onrender.com";
let allWorkouts = [];

function displayStatistics() {
    let totalDuration = 0;
    allWorkouts.forEach(workout => {
        totalDuration+= calculateDuration(workout);
        totalVolume +=  calculateTotalVolume(workout);
    })
    const minutes = Math.floor(totalDuration);
    const seconds = Math.floor((totalDuration * 60) % 60);

        document.querySelector("#total-duration").textContent =
    `${minutes}m ${seconds}s`;
    document.querySelector("#total-workouts").textContent = allWorkouts.length;
    document.querySelector("#total-volume").textContent = `${totalVolume.toLocaleString()} lbs`;
}

function calculateDuration(workout) {
    const start = new Date(workout.started_at);
    const end = new Date(workout.ended_at);

    const duration = (end - start)/60000;

    console.log(duration);

    return duration;
}

function calculateTotalVolume(workout){
    let volume = 0;

    workout.workout_sets.forEach(set=>{
        volume += set.weight * set.reps;
    })

    return volume;
}



function getWorkouts() {
    fetch(`${API_URL}/workouts`)
    .then(res=> res.json())
    .then(workouts => {
        allWorkouts = workouts.filter(workout => workout.ended_at);
        displayStatistics();
        console.log(allWorkouts);
    })
    .catch(error=>{
        console.log(error);
    })
}



getWorkouts();
