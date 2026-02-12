import React from 'react';
import { motion } from 'framer-motion';

interface GreetingHeaderProps {
    userName?: string;
}

export const GreetingHeader: React.FC<GreetingHeaderProps> = ({ userName }) => {
    return (
        <div className="flex flex-col items-center justify-center">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="flex flex-col items-center gap-3"
            >
                <div className="w-16 h-16 rounded-full bg-orange-100/10 flex items-center justify-center mb-2">
                    <span className="text-4xl">☀️</span> {/* Using an emoji/icon similar to the sun in the image */}
                </div>
                <h1 className="text-4xl font-serif text-foreground font-medium tracking-tight">
                    {userName ? `Hey there, ${userName}` : 'How can I help you?'}
                </h1>
            </motion.div>
        </div>
    );
};
