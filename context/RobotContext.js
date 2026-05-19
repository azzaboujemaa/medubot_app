import React, { createContext, useContext, useState } from "react";

const RobotContext = createContext();

export function RobotProvider({ children }) {
  const [robotStatus, setRobotStatus] = useState({
    connected: false,
    motorOn: false,
    direction: "Arrêt",
  });

  return (
    <RobotContext.Provider value={{ robotStatus, setRobotStatus }}>
      {children}
    </RobotContext.Provider>
  );
}

export function useRobot() {
  return useContext(RobotContext);
}