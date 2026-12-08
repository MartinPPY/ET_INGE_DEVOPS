output "alb_sg_id" {
  value = aws_security_group.alb.id
}

output "ms_sg_id" {
  value = aws_security_group.ms.id
}

output "rds_sg_id" {
  value = aws_security_group.rds.id
}
