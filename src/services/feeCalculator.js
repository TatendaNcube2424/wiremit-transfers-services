function calculateFee(amount) {

    // Validate the transfer amount
    if (!Number.isFinite(amount) || amount < 10 || amount > 1000) {
        throw new Error("Amount must be between 10 and 1000 USD");
    }

    // Convert the amount to cents
    const amountInCents = Math.round(amount * 100);

    // Calculate the 3% fee, with a minimum of 200 cents
    const feeInCents = Math.max(
        200,
        Math.round(amountInCents * 3 / 100)
    );

    // Convert the fee back to dollars
    return feeInCents / 100;
}

module.exports = { calculateFee };