import { useState } from "react";
import type { MonthNavigation } from "../../types/schedule.types";
import { formatYMD, getMonthGridRange } from "@/utils/dateHelper";

export const useMonthNavigation = (dayOfMonth?: Date): MonthNavigation => {
    const [monthStart, setMonthStart] = useState<Date>(() => {
        const today = dayOfMonth || new Date();
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        monthStart.setHours(0, 0, 0, 0);
        return monthStart;
    });

    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    const startStr = formatYMD(monthStart);
    const endStr = formatYMD(monthEnd);

    const daysOfMonth = Array.from({ length: monthEnd.getDate() - monthStart.getDate() + 1 }, (_, i) => {
        const d = new Date(monthStart);
        d.setDate(monthStart.getDate() + i);
        return d;
    })

    const monthGridRange = getMonthGridRange(monthStart);

    const handlePrevMonth = () => {
        setMonthStart((prev) => {
            const prevMonthStart: Date = new Date(prev.getFullYear(), prev.getMonth() - 1, 1);
            prevMonthStart.setHours(0, 0, 0, 0);
            return prevMonthStart;
        })
    }

    const handleNextMonth = () => {
        setMonthStart((prev) => {
            const nextMonthStart: Date = new Date(prev.getFullYear(), prev.getMonth() + 1, 1);
            nextMonthStart.setHours(0, 0, 0, 0);
            return nextMonthStart;
        })
    }

    const handleThisMonth = () => {
        const today = new Date();
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        monthStart.setHours(0, 0, 0, 0);
        setMonthStart(monthStart);
    }

    const handleNavigate = (year: number, month: number) => {
        if (year < 0 || month < 0 || month > 11) return;
        const monthStart = new Date(year, month, 1);
        monthStart.setHours(0, 0, 0, 0);
        setMonthStart(monthStart)
    }

    const isMonthEditable = (): boolean => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return true;
    }

    return {
        monthStart,
        monthEnd,
        startStr,
        endStr,
        daysOfMonth,
        monthGridRange,
        handlePrevMonth,
        handleNextMonth,
        handleThisMonth,
        handleNavigate,
        isMonthEditable
    }
}