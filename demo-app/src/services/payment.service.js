function confirmPayment(payment) {
  return payment && payment.customer ? payment.customer.id : undefined;
}

module.exports = { confirmPayment };
